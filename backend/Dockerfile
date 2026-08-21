# Etapa de build: compila o jar com Maven
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q package -DskipTests

# Etapa de execução: imagem leve com apenas o JRE
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

# Diretório das imagens enviadas pelos gestores (montado como volume)
RUN mkdir -p /app/uploads

EXPOSE 5000
ENTRYPOINT ["java", "-jar", "app.jar"]
