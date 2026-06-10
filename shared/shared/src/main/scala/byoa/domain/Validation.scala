package byoa.domain

import play.api.libs.json.*

final case class SaveValidation(valid: Boolean, reason: Option[String])

object Validation:

  val CardTypes: Set[String] =
    Set("image", "video", "movie", "social", "product", "book", "article", "audio", "note", "website", "link")

  /** Validate a save-card input. Same rule on both sides of the wire:
    * non-note cards need a URL; URL-less notes need content.
    */
  def validateSave(input: JsValue): SaveValidation =
    val url     = (input \ "url").asOpt[String].filter(_.nonEmpty)
    val cardType = (input \ "type").asOpt[String].getOrElse("link")
    val content = (input \ "content").asOpt[String].filter(_.nonEmpty)
    val title   = (input \ "title").asOpt[String].filter(_.nonEmpty)
    val imageUrl = (input \ "imageUrl").asOpt[String].filter(_.nonEmpty)

    if !CardTypes.contains(cardType) then
      SaveValidation(valid = false, reason = Some(s"Unknown card type: $cardType"))
    else if cardType == "note" then
      if content.isEmpty && title.isEmpty then
        SaveValidation(valid = false, reason = Some("A note needs a title or some content"))
      else SaveValidation(valid = true, reason = None)
    else if url.isEmpty then
      SaveValidation(valid = false, reason = Some("URL is required for non-note cards"))
    else if !url.exists(u => u.startsWith("http://") || u.startsWith("https://")) then
      SaveValidation(valid = false, reason = Some("URL must start with http:// or https://"))
    else if imageUrl.isEmpty then
      SaveValidation(valid = true, reason = Some("Card will show a placeholder until a preview is captured"))
    else SaveValidation(valid = true, reason = None)

  def toJson(v: SaveValidation): JsObject =
    Json.obj("valid" -> v.valid, "reason" -> v.reason)
