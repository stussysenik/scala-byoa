package byoa.js

import scala.scalajs.js.annotation.JSExportTopLevel
import play.api.libs.json.*
import byoa.domain.{PreviewLogic, Validation}

/** JS facade for the shared domain. The boundary is JSON strings — lossless,
  * allocation-cheap at feed scale, and free of interop edge cases.
  */
object Exports:

  /** card JSON → PreviewInfo JSON ({"_tag": "HasPreview", ...}) */
  @JSExportTopLevel("computePreview")
  def computePreview(cardJson: String): String =
    Json.stringify(PreviewLogic.toJson(PreviewLogic.compute(Json.parse(cardJson))))

  /** cards array JSON → {"visualIds": [...], "nonVisualIds": [...]} */
  @JSExportTopLevel("partitionByPreview")
  def partitionByPreview(cardsJson: String): String =
    val cards = Json.parse(cardsJson).asOpt[Seq[JsValue]].getOrElse(Seq.empty)
    val (visual, nonVisual) = PreviewLogic.partitionIds(cards)
    Json.stringify(Json.obj("visualIds" -> visual, "nonVisualIds" -> nonVisual))

  /** save input JSON → {"valid": true, "reason": null} */
  @JSExportTopLevel("validateCardForSave")
  def validateCardForSave(inputJson: String): String =
    Json.stringify(Validation.toJson(Validation.validateSave(Json.parse(inputJson))))
