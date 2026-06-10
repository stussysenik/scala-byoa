# Build from the repo ROOT (the build needs build.sbt + shared/):
#   docker build -f backend/Dockerfile -t byoa-backend .
#   docker run -p 9000:9000 -e APP_SECRET=<64 random chars> -v byoa-data:/app/data byoa-backend
#
# `data/cards.json` lives in /app/data — mount a volume or saves vanish on redeploy.

FROM sbtscala/scala-sbt:eclipse-temurin-17.0.13_11_1.10.7_3.3.4 AS build
WORKDIR /src
COPY build.sbt ./
COPY project/build.properties project/plugins.sbt ./project/
COPY shared ./shared
COPY backend ./backend
RUN sbt -batch backend/stage

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /src/backend/target/universal/stage /app
RUN mkdir -p /app/data
VOLUME /app/data
EXPOSE 9000
# APP_SECRET overrides the dev secret via application.conf's ${?APP_SECRET}.
CMD ["/app/bin/byoa-backend", "-Dhttp.port=9000", "-Dpidfile.path=/dev/null"]
