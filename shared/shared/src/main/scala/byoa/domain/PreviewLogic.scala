package byoa.domain

import play.api.libs.json.*

/** Visual state of a card, derived from its data. Mirrors the product's
  * 6-tier preview fallback chain: imageUrl → metadata.images[] → enrichment
  * in flight → note self-rendering → failed → none.
  */
enum PreviewInfo:
  case HasPreview(url: String)
  case HasMultiplePreviews(urls: List[String])
  case NoPreview
  case PreviewLoading(enrichmentStage: Option[String])
  case PreviewFailed(errors: List[String])

object PreviewLogic:

  private val InFlightStages = Set("scraping", "analyzing", "extracting")

  /** Compute the preview state for one card (lenient JSON — missing fields
    * are treated as absent, never as errors).
    */
  def compute(card: JsValue): PreviewInfo =
    val meta      = (card \ "metadata").asOpt[JsObject].getOrElse(Json.obj())
    val imageUrl  = (card \ "imageUrl").asOpt[String].filter(_.nonEmpty)
    val metaImgs  = (meta \ "images").asOpt[List[String]].getOrElse(Nil).filter(_.nonEmpty)
    val urls      = (imageUrl.toList ++ metaImgs).distinct

    val cardType  = (card \ "type").asOpt[String].getOrElse("website")
    val hasText   = (card \ "content").asOpt[String].exists(_.nonEmpty) ||
                    (card \ "title").asOpt[String].exists(_.nonEmpty)

    // Notes render their own content — they always have a visual.
    if cardType == "note" && hasText then return PreviewInfo.HasPreview("__note_content__")

    val stage      = (meta \ "enrichmentStage").asOpt[String]
    val processing = (meta \ "processing").asOpt[Boolean].getOrElse(false)
    if processing || stage.exists(InFlightStages.contains) then
      return PreviewInfo.PreviewLoading(stage)

    val isCarousel = (meta \ "isCarousel").asOpt[Boolean].getOrElse(false)
    val pending    = (meta \ "carouselPending").asOpt[Boolean].getOrElse(false)
    val extracted  = (meta \ "carouselExtracted").asOpt[Boolean].getOrElse(false)
    if isCarousel && (pending || !extracted) then
      return PreviewInfo.PreviewLoading(Some("carousel_extracting"))

    val errors =
      (meta \ "enrichmentError").asOpt[String].orElse {
        (meta \ "enrichmentFailedAt").asOpt[String].map(_ => "Enrichment failed")
      }.toList

    urls match
      case Nil if errors.nonEmpty => PreviewInfo.PreviewFailed(errors)
      case Nil                    => PreviewInfo.NoPreview
      case one :: Nil             => PreviewInfo.HasPreview(one)
      case many                   => PreviewInfo.HasMultiplePreviews(many)

  /** Loading counts as visual — the card WILL have a preview; don't flicker
    * it into the "no preview" sink.
    */
  def hasVisual(info: PreviewInfo): Boolean = info match
    case PreviewInfo.HasPreview(_) | PreviewInfo.HasMultiplePreviews(_) |
         PreviewInfo.PreviewLoading(_) => true
    case _ => false

  /** Partition card ids into (visual, nonVisual), preserving order. */
  def partitionIds(cards: Seq[JsValue]): (List[String], List[String]) =
    val (vis, non) = cards.partition(c => hasVisual(compute(c)))
    def ids(cs: Seq[JsValue]) = cs.flatMap(c => (c \ "id").asOpt[String]).toList
    (ids(vis), ids(non))

  def toJson(info: PreviewInfo): JsObject = info match
    case PreviewInfo.HasPreview(url) =>
      Json.obj("_tag" -> "HasPreview", "url" -> url)
    case PreviewInfo.HasMultiplePreviews(urls) =>
      Json.obj("_tag" -> "HasMultiplePreviews", "urls" -> urls)
    case PreviewInfo.NoPreview =>
      Json.obj("_tag" -> "NoPreview")
    case PreviewInfo.PreviewLoading(stage) =>
      Json.obj("_tag" -> "PreviewLoading", "enrichmentStage" -> stage)
    case PreviewInfo.PreviewFailed(errors) =>
      Json.obj("_tag" -> "PreviewFailed", "errors" -> errors)
