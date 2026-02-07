FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Install live-server globally
RUN npm install -g live-server

# Copy frontend files
COPY . .

# Create a simple startup script
RUN echo '#!/bin/sh\nlive-server --host=0.0.0.0 --port=3000 --no-browser --wait=1000 --cors' > /app/start.sh
RUN chmod +x /app/start.sh

EXPOSE 3000

CMD ["/app/start.sh"]