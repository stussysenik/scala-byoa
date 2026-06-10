package enrich

import play.api.libs.json.*
import play.api.libs.ws.WSClient
import play.api.libs.ws.DefaultBodyReadables.readableAsString

import java.net.URI
import javax.inject.{Inject, Singleton}
import scala.concurrent.duration.*
import scala.concurrent.{ExecutionContext, Future}
import scala.util.Try

final case class Enrichment(
    `type`: String,
    title: Option[String],
    imageUrl: Option[String],
    metadata: JsObject,
)

/** Best-effort link enrichment: classify by URL shape, then scrape
  * OpenGraph tags. Never fails a save — on any error the card keeps a
  * `previewFailed`-style metadata trail and ships anyway.
  */
@Singleton
class LinkEnricher @Inject() (ws: WSClient)(using ExecutionContext):

  private val ImageExt = List(".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg")

  def enrich(url: String): Future[Enrichment] =
    val host = Try(URI.create(url).getHost).toOption.getOrElse("").stripPrefix("www.")
    val path = Try(URI.create(url).getPath).toOption.getOrElse("")

    if ImageExt.exists(path.toLowerCase.endsWith) then
      Future.successful(Enrichment("image", None, Some(url), Json.obj("previewSource" -> "direct")))
    else
      youtubeId(url) match
        case Some(id) =>
          Future.successful(
            Enrichment(
              "video",
              None,
              Some(s"https://img.youtube.com/vi/$id/hqdefault.jpg"),
              Json.obj("platform" -> "youtube", "previewSource" -> "youtube_thumb"),
            )
          )
        case None => scrape(url, host)

  private def youtubeId(url: String): Option[String] =
    if !url.contains("youtube.com") && !url.contains("youtu.be") then None
    else
      val watch = """[?&]v=([\w-]{11})""".r
      val short = """youtu\.be/([\w-]{11})""".r
      watch.findFirstMatchIn(url).map(_.group(1))
        .orElse(short.findFirstMatchIn(url).map(_.group(1)))

  private def scrape(url: String, host: String): Future[Enrichment] =
    ws.url(url)
      .withRequestTimeout(6.seconds)
      .withFollowRedirects(true)
      .addHttpHeaders("User-Agent" -> "Mozilla/5.0 (compatible; BYOA/1.0; +https://byoa.dev)")
      .get()
      .map { res =>
        val html = res.body.take(300_000)
        def og(prop: String): Option[String] =
          val p1 = ("""(?is)<meta[^>]*property=["']og:""" + prop + """["'][^>]*content=["']([^"']+)["']""").r
          val p2 = ("""(?is)<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:""" + prop + """["']""").r
          p1.findFirstMatchIn(html).map(_.group(1))
            .orElse(p2.findFirstMatchIn(html).map(_.group(1)))
        def htmlTitle: Option[String] =
          """(?is)<title[^>]*>([^<]+)</title>""".r.unanchored
            .findFirstMatchIn(html).map(_.group(1).trim)

        val title    = og("title").orElse(htmlTitle).map(unescape)
        val image    = og("image").map(abs(url, _))
        val desc     = og("description").map(unescape)
        val siteType = og("type")

        val cardType = (siteType, host) match
          case (_, h) if h.contains("twitter.com") || h.contains("x.com")     => "social"
          case (_, h) if h.contains("instagram.com") || h.contains("reddit.com") => "social"
          case (Some(t), _) if t.startsWith("video")                          => "video"
          case (Some(t), _) if t.startsWith("article")                        => "article"
          case (Some(t), _) if t.startsWith("book")                           => "book"
          case (Some(t), _) if t.startsWith("product")                        => "product"
          case _                                                              => "website"

        Enrichment(
          cardType,
          title,
          image,
          Json.obj(
            "summary"          -> desc,
            "previewSource"    -> "opengraph",
            "enrichmentSource" -> "scrape",
          ).fields.filter(_._2 != JsNull).foldLeft(Json.obj())(_ + _),
        )
      }
      .recover { case e =>
        Enrichment(
          "website",
          None,
          None,
          Json.obj("enrichmentError" -> e.getMessage.take(200)),
        )
      }

  private def abs(base: String, candidate: String): String =
    Try(URI.create(base).resolve(candidate).toString).getOrElse(candidate)

  private def unescape(s: String): String =
    s.replace("&amp;", "&").replace("&quot;", "\"").replace("&#39;", "'")
      .replace("&lt;", "<").replace("&gt;", ">").replace("&#x27;", "'").trim
