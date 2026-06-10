package repo

import models.Card
import play.api.libs.json.*

import java.nio.file.{Files, Path, Paths, StandardCopyOption}
import java.time.Instant
import javax.inject.{Inject, Singleton}
import scala.jdk.CollectionConverters.*

/** Listing scope, mirroring the frontend's CardMode. */
enum CardMode:
  case Default, Archive, Trash

final case class Page(cards: Seq[Card], total: Int)

final case class ModeCounts(everything: Int, archive: Int, trash: Int)

/** In-memory store with JSON-file persistence. Single-user demo scale —
  * a SQL repo can replace this behind the same interface.
  */
@Singleton
class CardRepo @Inject() (env: play.api.Environment):

  private val dataFile: Path = env.rootPath.toPath.resolve("data/cards.json")
  private var cards: Vector[Card] = load()

  private def load(): Vector[Card] =
    if Files.exists(dataFile) then
      Json.parse(Files.readAllBytes(dataFile)).asOpt[Vector[Card]].getOrElse(Vector.empty)
    else Vector.empty

  private def persist(): Unit =
    Files.createDirectories(dataFile.getParent)
    val tmp = dataFile.resolveSibling("cards.json.tmp")
    Files.write(tmp, Json.prettyPrint(Json.toJson(cards)).getBytes("UTF-8"))
    Files.move(tmp, dataFile, StandardCopyOption.REPLACE_EXISTING)

  private def inMode(c: Card, mode: CardMode): Boolean = mode match
    case CardMode.Default => c.deletedAt.isEmpty && c.archivedAt.isEmpty
    case CardMode.Archive => c.deletedAt.isEmpty && c.archivedAt.isDefined
    case CardMode.Trash   => c.deletedAt.isDefined

  private def matches(c: Card, q: String): Boolean =
    val needle = q.toLowerCase
    def has(s: Option[String]) = s.exists(_.toLowerCase.contains(needle))
    has(c.title) || has(c.content) || has(c.url) ||
      c.tags.exists(_.toLowerCase.contains(needle)) ||
      (c.metadata \ "summary").asOpt[String].exists(_.toLowerCase.contains(needle))

  def list(page: Int, pageSize: Int, mode: CardMode, query: Option[String]): Page = synchronized {
    val scoped   = cards.filter(inMode(_, mode))
    val filtered = query.map(_.trim).filter(_.nonEmpty) match
      case Some(q) => scoped.filter(matches(_, q))
      case None    => scoped
    val sorted = filtered.sortBy(_.createdAt).reverse
    Page(sorted.slice((page - 1) * pageSize, page * pageSize), sorted.size)
  }

  def find(id: String): Option[Card] = synchronized(cards.find(_.id == id))

  def counts(): ModeCounts = synchronized {
    ModeCounts(
      everything = cards.count(inMode(_, CardMode.Default)),
      archive = cards.count(inMode(_, CardMode.Archive)),
      trash = cards.count(inMode(_, CardMode.Trash)),
    )
  }

  def insert(card: Card): Card = synchronized {
    cards = card +: cards
    persist()
    card
  }

  def update(id: String)(f: Card => Card): Option[Card] = synchronized {
    cards.find(_.id == id).map { existing =>
      val updated = f(existing).copy(id = existing.id, updatedAt = Instant.now())
      cards = cards.map(c => if c.id == id then updated else c)
      persist()
      updated
    }
  }

  def deleteForever(id: String): Boolean = synchronized {
    val before = cards.size
    cards = cards.filterNot(_.id == id)
    if cards.size != before then persist()
    cards.size != before
  }

  def seedIfEmpty(seed: => Seq[Card]): Unit = synchronized {
    if cards.isEmpty then
      cards = seed.toVector
      persist()
  }
