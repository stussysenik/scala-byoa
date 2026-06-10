import org.scalajs.linker.interface.ModuleKind
import sbtcrossproject.CrossPlugin.autoImport.{CrossType, crossProject}

ThisBuild / scalaVersion := "3.3.4"
ThisBuild / organization := "com.byoa"
ThisBuild / version      := "0.1.0"

// ---------------------------------------------------------------------------
// shared — pure domain logic, cross-compiled to JVM (Play) and JS (frontend).
// Business rules live here exactly once: preview fallback chain, card
// partitioning, and save validation.
// ---------------------------------------------------------------------------
lazy val shared = crossProject(JVMPlatform, JSPlatform)
  .crossType(CrossType.Full)
  .in(file("shared"))
  .settings(
    name := "byoa-shared",
    libraryDependencies ++= Seq(
      "org.playframework" %%% "play-json" % "3.0.4",
      "org.scalameta"     %%% "munit"     % "1.0.2" % Test,
    ),
  )
  .jsSettings(
    scalaJSLinkerConfig ~= { _.withModuleKind(ModuleKind.ESModule) },
    // Link straight into the frontend so Vite can import the domain module.
    Compile / fullLinkJS / scalaJSLinkerOutputDirectory :=
      baseDirectory.value / ".." / ".." / "frontend" / "src" / "shared-scala",
  )

lazy val sharedJvm = shared.jvm
lazy val sharedJs  = shared.js

// ---------------------------------------------------------------------------
// backend — Play JSON API. Thin controllers; domain rules come from `shared`.
// ---------------------------------------------------------------------------
lazy val backend = (project in file("backend"))
  .enablePlugins(PlayScala)
  .dependsOn(sharedJvm)
  .settings(
    name := "byoa-backend",
    libraryDependencies ++= Seq(
      guice,
      ws,
      "org.scalameta" %% "munit" % "1.0.2" % Test,
    ),
    // Play's templates/router are unused noise here — JSON API only.
    Compile / doc / sources := Seq.empty,
  )
