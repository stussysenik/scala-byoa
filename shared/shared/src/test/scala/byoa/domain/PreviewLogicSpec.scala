package byoa.domain

import munit.FunSuite
import play.api.libs.json.*

class PreviewLogicSpec extends FunSuite:

  private def card(fields: (String, Json.JsValueWrapper)*): JsValue = Json.obj(fields*)

  test("imageUrl yields HasPreview"):
    val c = card("id" -> "1", "type" -> "image", "imageUrl" -> "https://x/img.png")
    assertEquals(PreviewLogic.compute(c), PreviewInfo.HasPreview("https://x/img.png"))

  test("imageUrl plus metadata.images yields HasMultiplePreviews, deduped"):
    val c = card(
      "id" -> "1", "type" -> "image", "imageUrl" -> "https://x/a.png",
      "metadata" -> Json.obj("images" -> Json.arr("https://x/a.png", "https://x/b.png")),
    )
    assertEquals(
      PreviewLogic.compute(c),
      PreviewInfo.HasMultiplePreviews(List("https://x/a.png", "https://x/b.png")),
    )

  test("note with content renders itself"):
    val c = card("id" -> "1", "type" -> "note", "content" -> "remember this")
    assertEquals(PreviewLogic.compute(c), PreviewInfo.HasPreview("__note_content__"))

  test("processing card is PreviewLoading"):
    val c = card("id" -> "1", "type" -> "article",
      "metadata" -> Json.obj("processing" -> true, "enrichmentStage" -> "scraping"))
    assertEquals(PreviewLogic.compute(c), PreviewInfo.PreviewLoading(Some("scraping")))

  test("enrichment error with no images is PreviewFailed"):
    val c = card("id" -> "1", "type" -> "article",
      "metadata" -> Json.obj("enrichmentError" -> "boom"))
    assertEquals(PreviewLogic.compute(c), PreviewInfo.PreviewFailed(List("boom")))

  test("bare link card has NoPreview"):
    val c = card("id" -> "1", "type" -> "website", "url" -> "https://example.com")
    assertEquals(PreviewLogic.compute(c), PreviewInfo.NoPreview)

  test("partitionIds keeps loading cards in the visual group"):
    val loading = card("id" -> "a", "type" -> "article",
      "metadata" -> Json.obj("processing" -> true))
    val bare    = card("id" -> "b", "type" -> "website")
    val (vis, non) = PreviewLogic.partitionIds(Seq(loading, bare))
    assertEquals(vis, List("a"))
    assertEquals(non, List("b"))

class ValidationSpec extends FunSuite:

  test("non-note without URL is rejected"):
    val v = Validation.validateSave(Json.obj("type" -> "article"))
    assertEquals(v.valid, false)

  test("note with content is valid"):
    val v = Validation.validateSave(Json.obj("type" -> "note", "content" -> "hi"))
    assertEquals(v, SaveValidation(true, None))

  test("empty note is rejected"):
    val v = Validation.validateSave(Json.obj("type" -> "note"))
    assertEquals(v.valid, false)

  test("link without imageUrl is valid but warns"):
    val v = Validation.validateSave(Json.obj("type" -> "link", "url" -> "https://example.com"))
    assertEquals(v.valid, true)
    assert(v.reason.isDefined)

  test("malformed URL is rejected"):
    val v = Validation.validateSave(Json.obj("type" -> "link", "url" -> "notaurl"))
    assertEquals(v.valid, false)
