package repo

import com.google.inject.AbstractModule
import models.Card
import play.api.libs.json.*

import javax.inject.{Inject, Singleton}

/** Seeds a fresh install with a small curated library so the feed is alive
  * on first run. Runs once; a non-empty store is never touched.
  */
@Singleton
class Seeder @Inject() (repo: CardRepo):

  private def img(seed: String, w: Int, h: Int) =
    s"https://picsum.photos/seed/$seed/$w/$h"

  repo.seedIfEmpty(
    Seq(
      Card.fresh(
        "image",
        Some("Brutalist concrete stairwell, Barbican"),
        None,
        Some("https://unsplash.com/s/photos/brutalism"),
        Some(img("brutal", 640, 880)),
        Json.obj("colorCategory" -> "monochrome"),
        Seq("architecture", "brutalism", "inspiration"),
      ),
      Card.fresh(
        "article",
        Some("The Shape of a Mac App in 2026"),
        None,
        Some("https://example.com/shape-of-a-mac-app"),
        Some(img("macapp", 640, 420)),
        Json.obj("summary" -> "What native software still does better — and why indie Mac apps keep winning on feel.", "readingTime" -> 9),
        Seq("design", "reading-list", "editorial"),
      ),
      Card.fresh(
        "note",
        Some("Algorithm idea"),
        Some("Rank cards by tag-overlap with the last 10 things I opened. Serendipity = topology of my own interests, not randomness."),
        None,
        None,
        Json.obj(),
        Seq("byoa", "idea"),
      ),
      Card.fresh(
        "video",
        Some("Designing the mymind feed — masonry that breathes"),
        None,
        Some("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
        Some("https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg"),
        Json.obj("platform" -> "youtube", "duration" -> "12:40"),
        Seq("design", "video"),
      ),
      Card.fresh(
        "image",
        Some("Editorial palette — warm neutrals"),
        None,
        None,
        Some(img("palette", 640, 640)),
        Json.obj("colorCategory" -> "warm", "colors" -> Json.arr("#FF6B4A", "#F7F6F3", "#1A1A1A")),
        Seq("color", "visual", "saturated"),
      ),
      Card.fresh(
        "social",
        Some("Thread: functional core, imperative shell"),
        Some("State machines at the boundary, pure functions in the middle. The UI is a projection of the machine's snapshot — nothing more."),
        Some("https://x.com/example/status/1"),
        Some(img("thread", 640, 500)),
        Json.obj("authorHandle" -> "@grugbrain", "engagement" -> Json.obj("likes" -> 2400, "retweets" -> 312)),
        Seq("engineering", "fp"),
      ),
      Card.fresh(
        "book",
        Some("Domain Modeling Made Functional"),
        None,
        Some("https://pragprog.com/titles/swdddf/domain-modeling-made-functional/"),
        Some(img("dmmf", 640, 940)),
        Json.obj("author" -> "Scott Wlaschin", "summary" -> "Tackle software complexity with domain-driven design and F#."),
        Seq("reading-list", "fp", "architecture"),
      ),
      Card.fresh(
        "website",
        Some("Tachyons — built for designing in the browser"),
        None,
        Some("https://tachyons.io"),
        Some(img("tachyons", 640, 400)),
        Json.obj("summary" -> "Functional CSS for humans. Quickly build and design new UI without writing CSS."),
        Seq("css", "atomic-design", "reference"),
      ),
      Card.fresh(
        "image",
        Some("Moonrise over the studio"),
        None,
        None,
        Some(img("moon", 640, 800)),
        Json.obj("colorCategory" -> "cool"),
        Seq("photography", "mood"),
      ),
      Card.fresh(
        "note",
        None,
        Some("Saving should feel instant. Enrichment is allowed to be slow — the card just breathes (pulse placeholder) until the preview lands."),
        None,
        None,
        Json.obj(),
        Seq("ux", "byoa"),
      ),
      Card.fresh(
        "product",
        Some("Field Notes — Expedition Edition"),
        None,
        Some("https://fieldnotesbrand.com"),
        Some(img("fieldnotes", 640, 460)),
        Json.obj("price" -> "$12.95"),
        Seq("stationery", "product"),
      ),
      Card.fresh(
        "article",
        Some("Scala.js in anger: sharing domain logic with the browser"),
        None,
        Some("https://example.com/scalajs-shared-domain"),
        Some(img("scalajs", 640, 380)),
        Json.obj("summary" -> "One codebase for validation and grouping rules, compiled for the JVM and the browser.", "readingTime" -> 7),
        Seq("scala", "engineering", "reading-list"),
      ),
    )
  )

class SeedModule extends AbstractModule:
  override def configure(): Unit =
    bind(classOf[Seeder]).asEagerSingleton()
