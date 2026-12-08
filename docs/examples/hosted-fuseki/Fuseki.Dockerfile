FROM eclipse-temurin:21-jre@sha256:6685f53f44eb3e4878625c6995e05384066e9d400df2eb18fcc7888740492ec7
WORKDIR /srv/fuseki
COPY jena-fuseki-server.jar /opt/fuseki.jar
RUN echo 'd28c1eaf703122ee628895a460c20fa4aa60a892f435d403ea8c036f241da1f8  /opt/fuseki.jar' | sha256sum -c - \
    && chmod 0444 /opt/fuseki.jar && mkdir -p /data/tdb && chown -R 10001:10001 /srv/fuseki /data
USER 10001:10001
ENTRYPOINT ["java","-Djava.net.preferIPv4Stack=true","-jar","/opt/fuseki.jar"]
CMD ["--localhost","--tdb2","--update","--loc=/data/tdb","--port","3030","/weftlet"]
