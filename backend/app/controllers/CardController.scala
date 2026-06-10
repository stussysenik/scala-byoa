package controllers

import byoa.domain.Validation
import enrich.LinkEnricher
import models.Card
import play.api.libs.json.*
import play.api.mvc.*
import repo.{CardMode, CardRepo}

import java.time.Instant
import javax.inject.{Inject, Singleton}
import scala.concurrent.ExecutionContext

/** Thin HTTP layer. Validation comes from the shared domain module; data
  * access from the repo; enrichment from the enricher. No business rules here.
  */
@Singleton
class CardController @Inject() (
    cc: ControllerComponents,
    repo: CardRepo,
    enricher: LinkEnricher,
)(using ExecutionContext)
    extends AbstractController(cc):

  private def envelope(cards: Seq[Card], total: Int, page: Int, pageSize: Int): JsObject =
    val counts = repo.counts()
    Json.obj(
      "data" -> cards,
      "meta" -> Json.obj(
        "total"   -> total,
        "page"    -> page,
        "perPage" -> pageSize,
        "counts" -> Json.obj(
          "everything" -> counts.everything,
          "archive"    -> counts.archive,
          "trash"      -> counts.trash,
        ),
      ),
    )

  def list(page: Int, perPage: Int, archived: Int, trashed: Int, q: Option[String]): Action[AnyContent] =
    Action {
      val mode =
        if trashed == 1 then CardMode.Trash
        else if archived == 1 then CardMode.Archive
        else CardMode.Default
      val result = repo.list(page.max(1), perPage.min(100).max(1), mode, q)
      Ok(envelope(result.cards, result.total, page.max(1), perPage.min(100).max(1)))
    }

  def get(id: String): Action[AnyContent] = Action {
    repo.find(id) match
      case Some(card) => Ok(Json.obj("data" -> card))
      case None       => NotFound(Json.obj("message" -> "Card not found"))
  }

  /** Saves are instant. Link cards come back with `metadata.processing=true`
    * and enrich on a background Future that patches the repo when done — the
    * frontend polls until the preview lands.
    */
  def create: Action[JsValue] = Action(parse.json) { request =>
    val input = request.body
    val validation = Validation.validateSave(input)
    if !validation.valid then UnprocessableEntity(Json.obj("message" -> validation.reason))
    else
      val url      = (input \ "url").asOpt[String].filter(_.nonEmpty)
      val reqType  = (input \ "type").asOpt[String]
      val title    = (input \ "title").asOpt[String].filter(_.nonEmpty)
      val content  = (input \ "content").asOpt[String].filter(_.nonEmpty)
      val imageUrl = (input \ "imageUrl").asOpt[String].filter(_.nonEmpty)
      val tags     = (input \ "tags").asOpt[Seq[String]].getOrElse(Seq.empty)

      val card = url match
        case Some(u) if imageUrl.isEmpty =>
          val pending = repo.insert(
            Card.fresh(
              reqType.getOrElse("link"),
              title,
              content,
              url,
              None,
              Json.obj("processing" -> true, "enrichmentStage" -> "fetching"),
              tags,
            )
          )
          enricher.enrich(u).foreach { e =>
            val cardType = reqType.filter(t => t != "link" && t != "website").getOrElse(e.`type`)
            repo.update(pending.id) { c =>
              c.copy(
                `type` = cardType,
                title = c.title.orElse(e.title),
                imageUrl = e.imageUrl,
                metadata = e.metadata,
              )
            }
          }
          pending
        case _ =>
          repo.insert(
            Card.fresh(
              reqType.getOrElse(if url.isEmpty then "note" else "link"),
              title,
              content,
              url,
              imageUrl,
              Json.obj(),
              tags,
            )
          )

      Created(Json.obj("data" -> card))
  }

  /** PATCH — partial update: title, content, tags, archive/restore, trash/restore. */
  def update(id: String): Action[JsValue] = Action(parse.json) { request =>
    val body = request.body
    repo.update(id) { card =>
      card.copy(
        title = (body \ "title").asOpt[String].orElse(card.title),
        content = (body \ "content").asOpt[String].orElse(card.content),
        tags = (body \ "tags").asOpt[Seq[String]].getOrElse(card.tags),
        archivedAt = (body \ "archived").asOpt[Boolean] match
          case Some(true)  => Some(Instant.now())
          case Some(false) => None
          case None        => card.archivedAt,
        deletedAt = (body \ "trashed").asOpt[Boolean] match
          case Some(true)  => Some(Instant.now())
          case Some(false) => None
          case None        => card.deletedAt,
      )
    } match
      case Some(card) => Ok(Json.obj("data" -> card))
      case None       => NotFound(Json.obj("message" -> "Card not found"))
  }

  /** DELETE — soft-deletes active cards; permanently removes already-trashed ones. */
  def delete(id: String): Action[AnyContent] = Action {
    repo.find(id) match
      case None => NotFound(Json.obj("message" -> "Card not found"))
      case Some(card) if card.deletedAt.isDefined =>
        repo.deleteForever(id)
        NoContent
      case Some(_) =>
        repo.update(id)(_.copy(deletedAt = Some(Instant.now())))
        NoContent
  }
