# زبدة: the site served by Nginx. The admin page is not part of the image.
FROM nginx:1.28-alpine

# the latest fixed system libraries (brotli and the rest) on every build
RUN apk upgrade --no-cache

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/
# زبدة للتدريب التعاوني: a site of its own, served on tadreeb.zobdah.site
COPY tadreeb/ /usr/share/nginx/tadreeb/

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
