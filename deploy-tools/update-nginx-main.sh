#!/bin/bash

# Update main Nginx configuration
sudo tee /etc/nginx/nginx.conf << 'EOF'
# For more information on configuration, see:
#   * Official English Documentation: http://nginx.org/en/docs/
#   * Official Russian Documentation: http://nginx.org/ru/docs/

user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

# Load dynamic modules. See /usr/share/doc/nginx/README.dynamic.
include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    log_format main_with_query '$remote_addr - $remote_user [$time_local] '
                               '"$request" $status $body_bytes_sent '
                               '"$http_referer" "$http_user_agent" '
                               '"$http_x_forwarded_for" - Query: "$query_string" Args: "$args"';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    # Compression settings
    gzip on;
    gzip_disable "msie6";
    gzip_comp_level 6;
    gzip_min_length 1100;
    gzip_buffers 16 8k;
    gzip_proxied any;
    gzip_types text/plain text/css application/json application/x-javascript application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Main server block
    server {
        listen 80;
        server_name _;

        # Increase buffer sizes for this server
        proxy_buffer_size 128k;
        proxy_buffers 4 256k;
        proxy_busy_buffers_size 256k;

        # Debug headers to trace the request
        add_header X-Backend-Server $hostname;
        add_header X-Request-ID $request_id;

        # Set longer timeouts for slower endpoints
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;

        # Root health check endpoint - special case
        location = /health {
            access_log /var/log/nginx/health_debug.log main_with_query;

            # Route to the real backend
            proxy_pass http://localhost:3001/api/health;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # UDF endpoint handling - No /api prefix
        location /udf/ {
            access_log /var/log/nginx/udf_debug.log main_with_query;

            # Route to the UDF server
            proxy_pass http://localhost:3002;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Direct access to token endpoint - commonly used with the base URL
        location = /tokens {
            access_log /var/log/nginx/tokens_debug.log main_with_query;

            # Route to the real backend with api prefix
            proxy_pass http://localhost:3001/api/tokens;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Direct access to auth endpoint - also handle auth/status and auth/health
        location /auth {
            access_log /var/log/nginx/auth_debug.log main_with_query;

            # Route directly to the auth API
            proxy_pass http://localhost:3001/api/auth;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Add debugging headers
            add_header X-Original-URI $request_uri;
            add_header X-Rewritten-URI $uri;

            # Do not buffer
            proxy_buffering off;
        }

        # Direct access to huggingface endpoint
        location /huggingface/ {
            access_log /var/log/nginx/huggingface_debug.log main_with_query;

            # Route to the real backend with api prefix
            proxy_pass http://localhost:3001/api/huggingface/;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Direct access to assets endpoint
        location /assets/ {
            access_log /var/log/nginx/assets_debug.log main_with_query;

            # Route to the real backend with api prefix
            proxy_pass http://localhost:3001/api/assets/;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Direct access to portfolio endpoint
        location /portfolio/ {
            access_log /var/log/nginx/portfolio_debug.log main_with_query;

            # Route to the real backend with api prefix
            proxy_pass http://localhost:3001/api/portfolio/;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Direct access to models endpoint
        location /models {
            access_log /var/log/nginx/models_debug.log main_with_query;

            # Route to the real backend with api prefix
            proxy_pass http://localhost:3001/api/huggingface/models;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # API endpoints with /api prefix preserved
        location /api/ {
            access_log /var/log/nginx/api_debug.log main_with_query;

            # Route to the real backend
            proxy_pass http://localhost:3001;

            # Important headers
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Do not buffer
            proxy_buffering off;
        }

        # Default handler
        location / {
            access_log /var/log/nginx/default_debug.log main_with_query;

            # Just return a simple notice
            return 200 'API Server is running. Please use /api/ endpoints.';
        }
    }
}
EOF

# Test the configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx 