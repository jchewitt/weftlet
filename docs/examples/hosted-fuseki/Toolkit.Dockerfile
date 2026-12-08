FROM node:24-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f
WORKDIR /opt/weftlet
COPY archives/*.tgz /tmp/packages/
RUN npm install --ignore-scripts --omit=dev --no-audit --no-fund /tmp/packages/*.tgz \
    && rm -r /tmp/packages && npm cache clean --force
USER node
ENTRYPOINT ["node","/opt/weftlet/node_modules/@weftlet/toolkit/dist/cli.js"]
