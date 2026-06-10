package controllers

import enrich.{Enrichment, LinkEnricher}
import models.Card
import play.api.libs.json.*
import play.api.test.FakeRequest
import play.api.test.Helpers
import play.api.test.Helpers.{contentAsJson, status, defaultAwaitTimeout}
import repo.CardRepo

import scala.concurrent.{ExecutionContext, Future}

/** Controller spec against a real repo (temp dir) and a stubbed enricher.
  * The parasitic EC makes the "background" enrichment run synchronously, so
  * the async-save contract is assertable without sleeps.
  */
class CardControllerSpec extends munit.FunSuite:

  given ExecutionContext = ExecutionContext.parasitic

  private def freshController(): (CardController, CardRepo) =
    val tmp  = java.nio.file.Files.createTempDirectory("byoa-test").toFile
    val repo = new CardRepo(play.api.Environment.simple(tmp))
    val enricher = new LinkEnricher(null):
      override def enrich(url: String): Future[Enrichment] =
        Future.successful(
          Enrichment("article", Some("Scraped title"), Some("https://img.example/x.jpg"), Json.obj("summary" -> "scraped"))
        )
    (CardController(Helpers.stubControllerComponents(), repo, enricher), repo)

  private def insert(repo: CardRepo, title: String): Card =
    repo.insert(Card.fresh("note", Some(title), Some("body"), None, None, Json.obj(), Seq.empty))

  test("list returns the envelope: data, total, page and per-mode counts") {
    val (controller, repo) = freshController()
    insert(repo, "one")
    insert(repo, "two")

    val result = controller.list(1, 24, 0, 0, None)(FakeRequest())
    assertEquals(status(result), 200)

    val json = contentAsJson(result)
    assertEquals((json \ "data").as[Seq[JsValue]].size, 2)
    assertEquals((json \ "meta" \ "total").as[Int], 2)
    assertEquals((json \ "meta" \ "counts" \ "everything").as[Int], 2)
    assertEquals((json \ "meta" \ "counts" \ "archive").as[Int], 0)
    assertEquals((json \ "meta" \ "counts" \ "trash").as[Int], 0)
  }

  test("create rejects an empty save with 422 via the shared validation") {
    val (controller, _) = freshController()
    val result = controller.create(FakeRequest().withBody(Json.obj()))
    assertEquals(status(result), 422)
    assert((contentAsJson(result) \ "message").as[String].nonEmpty)
  }

  test("create returns a processing card instantly and patches it after enrichment") {
    val (controller, repo) = freshController()
    val result = controller.create(FakeRequest().withBody(Json.obj("url" -> "https://example.org/post")))
    assertEquals(status(result), 201)

    val returned = contentAsJson(result) \ "data"
    assertEquals((returned \ "metadata" \ "processing").as[Boolean], true)
    assertEquals((returned \ "imageUrl").asOpt[String], None)

    // Parasitic EC: the enrichment Future has already patched the repo.
    val settled = repo.find((returned \ "id").as[String]).get
    assertEquals(settled.`type`, "article")
    assertEquals(settled.title, Some("Scraped title"))
    assertEquals(settled.imageUrl, Some("https://img.example/x.jpg"))
    assertEquals((settled.metadata \ "processing").asOpt[Boolean], None)
  }

  test("a note save needs no enrichment and carries no processing flag") {
    val (controller, _) = freshController()
    val result =
      controller.create(FakeRequest().withBody(Json.obj("type" -> "note", "content" -> "a thought")))
    assertEquals(status(result), 201)
    assertEquals((contentAsJson(result) \ "data" \ "metadata" \ "processing").asOpt[Boolean], None)
  }

  test("patch archives a card and the default listing excludes it") {
    val (controller, repo) = freshController()
    val card = insert(repo, "to archive")

    val patched = controller.update(card.id)(FakeRequest().withBody(Json.obj("archived" -> true)))
    assertEquals(status(patched), 200)
    assert(repo.find(card.id).get.archivedAt.isDefined)

    val listed = contentAsJson(controller.list(1, 24, 0, 0, None)(FakeRequest()))
    assertEquals((listed \ "meta" \ "total").as[Int], 0)
    assertEquals((listed \ "meta" \ "counts" \ "archive").as[Int], 1)
  }

  test("delete soft-deletes first, then deletes forever") {
    val (controller, repo) = freshController()
    val card = insert(repo, "doomed")

    assertEquals(status(controller.delete(card.id)(FakeRequest())), 204)
    assert(repo.find(card.id).exists(_.deletedAt.isDefined))

    assertEquals(status(controller.delete(card.id)(FakeRequest())), 204)
    assertEquals(repo.find(card.id), None)

    assertEquals(status(controller.delete(card.id)(FakeRequest())), 404)
  }
