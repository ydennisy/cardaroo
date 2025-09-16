IMAGE_NAME := gcards-backend
CONTAINER_NAME := gcards-backend-container

# Environment variables forwarded during Cloud Run deploys
GCLOUD_ENV_VARS = \
	NODE_ENV=$(NODE_ENV),\
	PORT=$(PORT),\
	LOG_LEVEL=$(LOG_LEVEL),\
	LOG_PRETTY=$(LOG_PRETTY),\
	FRONTEND_URL=$(FRONTEND_URL),\
	DATABASE_URL=$(DATABASE_URL),\
	DATABASE_TOKEN=$(DATABASE_TOKEN),\
	USE_MOCK_AI=$(USE_MOCK_AI),\
	USE_GCLOUD_STORAGE=$(USE_GCLOUD_STORAGE),\
	GOOGLE_CLOUD_PROJECT=$(GOOGLE_CLOUD_PROJECT),\
	GOOGLE_CLOUD_LOCATION=$(GOOGLE_CLOUD_LOCATION),\
	GOOGLE_CLOUD_STORAGE_BUCKET=$(GOOGLE_CLOUD_STORAGE_BUCKET),\
	PRODIGI_API_KEY=$(PRODIGI_API_KEY),\
	PRODIGI_API_URL=$(PRODIGI_API_URL),\
	STRIPE_SECRET_KEY=$(STRIPE_SECRET_KEY),\
	STRIPE_WEBHOOK_SECRET=$(STRIPE_WEBHOOK_SECRET)

# Build the Docker image
build:
	docker build -t $(IMAGE_NAME) .

# Run the Docker container with test environment variables
run:
	docker run -d -p 8080:8080 --name $(CONTAINER_NAME) \
		-e NODE_ENV=production \
		-e PORT=8080 \
		-e LOG_LEVEL=info \
		-e LOG_PRETTY=false \
		-e FRONTEND_URL=http://localhost:3000 \
		-e DATABASE_URL=file:///tmp/test.db \
		-e USE_MOCK_AI=true \
		-e USE_GCLOUD_STORAGE=false \
		-e GOOGLE_CLOUD_PROJECT=test \
		-e GOOGLE_CLOUD_LOCATION=test \
		-e GOOGLE_CLOUD_STORAGE_BUCKET=test \
		-e PRODIGI_API_KEY=test \
		-e PRODIGI_API_URL=test \
		-e STRIPE_SECRET_KEY=test \
		-e STRIPE_WEBHOOK_SECRET=test \
		$(IMAGE_NAME)

# Test the health endpoint
test:
	@echo "Testing health endpoint..."
	@sleep 2
	@curl -s http://localhost:8080/health || (echo "Health endpoint test failed" && exit 1)
	@echo "\nHealth endpoint test passed!"

# Stop the container
stop:
	docker stop $(CONTAINER_NAME) || true

# Clean up the container
clean:
	docker stop $(CONTAINER_NAME) || true
	docker rm $(CONTAINER_NAME) || true

# Build, run, and test in one command
all: clean build run test
	@echo "Build, run, and test completed successfully!"

# Show container logs
logs:
	docker logs $(CONTAINER_NAME)

# Show container status
status:
	docker ps -a | grep $(CONTAINER_NAME)

# Deploy to Cloud Run
gcloud-deploy:
	gcloud run deploy gcards-backend \
		--source . \
		--project $(GOOGLE_CLOUD_PROJECT) \
		--region europe-west1 \
		--allow-unauthenticated \
		--min-instances 0 --max-instances 1 \
		--cpu 1 --memory 256Mi \
		--set-env-vars NODE_ENV=$(NODE_ENV) \
		--set-env-vars PORT=$(PORT) \
		--set-env-vars LOG_LEVEL=$(LOG_LEVEL) \
		--set-env-vars LOG_PRETTY=$(LOG_PRETTY) \
		--set-env-vars FRONTEND_URL=$(FRONTEND_URL) \
		--set-env-vars DATABASE_URL=$(DATABASE_URL) \
		--set-env-vars DATABASE_TOKEN=$(DATABASE_TOKEN) \
		--set-env-vars USE_MOCK_AI=$(USE_MOCK_AI) \
		--set-env-vars USE_GCLOUD_STORAGE=$(USE_GCLOUD_STORAGE) \
		--set-env-vars GOOGLE_CLOUD_PROJECT=$(GOOGLE_CLOUD_PROJECT) \
		--set-env-vars GOOGLE_CLOUD_LOCATION=$(GOOGLE_CLOUD_LOCATION) \
		--set-env-vars GOOGLE_CLOUD_STORAGE_BUCKET=$(GOOGLE_CLOUD_STORAGE_BUCKET) \
		--set-env-vars PRODIGI_API_KEY=$(PRODIGI_API_KEY) \
		--set-env-vars PRODIGI_API_URL=$(PRODIGI_API_URL) \
		--set-env-vars STRIPE_SECRET_KEY=$(STRIPE_SECRET_KEY) \
		--set-env-vars STRIPE_WEBHOOK_SECRET=$(STRIPE_WEBHOOK_SECRET) \
		--set-env-vars RESEND_API_KEY=$(RESEND_API_KEY)

.PHONY: build run test stop clean all logs status gcloud-deploy
