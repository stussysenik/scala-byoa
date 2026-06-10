package models

import play.api.libs.json.*

import java.time.Instant
import java.util.UUID

/** The card aggregate. `metadata` stays an open JsObject — enrichment writes
  * whatever facts it finds and the shared domain logic reads them leniently.
  */
final case class Card(
    id: String,
    userId: String,
    `type`: String,
    title: Option[String],
    content: Option[String],
    url: Option[String],
    imageUrl: Option[String],
    metadata: JsObject,
    tags: Seq[String],
    createdAt: Instant,
    updatedAt: Instant,
    deletedAt: Option[Instant],
    archivedAt: Option[Instant],
)

object Card:
  given OFormat[Card] = Json.format[Card]

  def fresh(
      `type`: String,
      title: Option[String],
      content: Option[String],
      url: Option[String],
      imageUrl: Option[String],
      metadata: JsObject,
      tags: Seq[String],
  ): Card =
    val now = Instant.now()
    Card(
      id = UUID.randomUUID().toString,
      userId = "demo",
      `type` = `type`,
      title = title,
      content = content,
      url = url,
      imageUrl = imageUrl,
      metadata = metadata,
      tags = tags,
      createdAt = now,
      updatedAt = now,
      deletedAt = None,
      archivedAt = None,
    )
