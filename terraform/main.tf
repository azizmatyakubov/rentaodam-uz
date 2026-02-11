terraform {
  required_version = ">= 1.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }

  backend "gcs" {
    bucket = "rentahuman-terraform-state"
    prefix = "terraform/state"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# Variables
variable "project_id" {
  description = "GCP Project ID"
  type        = string
  default     = "rentahuman-prod"
}

variable "region" {
  description = "GCP Region"
  type        = string
  default     = "us-west1"
}

variable "service_name" {
  description = "Cloud Run service name"
  type        = string
  default     = "rentahuman"
}

# Enable required APIs
resource "google_project_service" "run" {
  service            = "run.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "artifactregistry" {
  service            = "artifactregistry.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "cloudbuild" {
  service            = "cloudbuild.googleapis.com"
  disable_on_destroy = false
}

# Artifact Registry for Docker images
resource "google_artifact_registry_repository" "rentahuman" {
  location      = var.region
  repository_id = "rentahuman"
  description   = "Docker images for rentahuman.ai"
  format        = "DOCKER"

  depends_on = [google_project_service.artifactregistry]
}

# Cloud Run Service
resource "google_cloud_run_v2_service" "rentahuman" {
  name     = var.service_name
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    scaling {
      min_instance_count = 0
      max_instance_count = 10
    }

    containers {
      image = "${var.region}-docker.pkg.dev/${var.project_id}/rentahuman/app:latest"

      ports {
        container_port = 8080
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle = true # Scale to zero
      }

      # Environment variables (secrets managed via Secret Manager)
      env {
        name  = "NODE_ENV"
        value = "production"
      }

      env {
        name  = "NEXT_PUBLIC_FIREBASE_PROJECT_ID"
        value = var.project_id
      }

      env {
        name  = "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"
        value = "${var.project_id}.firebaseapp.com"
      }

      env {
        name  = "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"
        value = "${var.project_id}.firebasestorage.app"
      }

      # These will be set via Secret Manager
      env {
        name = "NEXT_PUBLIC_FIREBASE_API_KEY"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.firebase_api_key.secret_id
            version = "latest"
          }
        }
      }

      env {
        name = "NEXT_PUBLIC_FIREBASE_APP_ID"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.firebase_app_id.secret_id
            version = "latest"
          }
        }
      }

      env {
        name = "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.firebase_messaging_sender_id.secret_id
            version = "latest"
          }
        }
      }

      env {
        name = "FIREBASE_SERVICE_ACCOUNT_KEY_BASE64"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.firebase_service_account.secret_id
            version = "latest"
          }
        }
      }
    }

    service_account = google_service_account.rentahuman.email
  }

  depends_on = [
    google_project_service.run,
    google_artifact_registry_repository.rentahuman,
    google_secret_manager_secret_version.firebase_api_key,
    google_secret_manager_secret_version.firebase_app_id,
    google_secret_manager_secret_version.firebase_messaging_sender_id,
    google_secret_manager_secret_version.firebase_service_account,
  ]
}

# Allow unauthenticated access (public website)
resource "google_cloud_run_v2_service_iam_member" "public" {
  location = google_cloud_run_v2_service.rentahuman.location
  name     = google_cloud_run_v2_service.rentahuman.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# Service Account for Cloud Run
resource "google_service_account" "rentahuman" {
  account_id   = "rentahuman-run"
  display_name = "RentAHuman Cloud Run Service Account"
}

# Grant Firestore access to service account
resource "google_project_iam_member" "firestore" {
  project = var.project_id
  role    = "roles/datastore.user"
  member  = "serviceAccount:${google_service_account.rentahuman.email}"
}

# Grant Secret Manager access
resource "google_project_iam_member" "secrets" {
  project = var.project_id
  role    = "roles/secretmanager.secretAccessor"
  member  = "serviceAccount:${google_service_account.rentahuman.email}"
}

# Secret Manager secrets
resource "google_secret_manager_secret" "firebase_api_key" {
  secret_id = "firebase-api-key"
  replication {
    auto {}
  }
}

resource "google_secret_manager_secret" "firebase_app_id" {
  secret_id = "firebase-app-id"
  replication {
    auto {}
  }
}

resource "google_secret_manager_secret" "firebase_messaging_sender_id" {
  secret_id = "firebase-messaging-sender-id"
  replication {
    auto {}
  }
}

resource "google_secret_manager_secret" "firebase_service_account" {
  secret_id = "firebase-service-account"
  replication {
    auto {}
  }
}

# Secret versions (will be populated manually or via CI)
resource "google_secret_manager_secret_version" "firebase_api_key" {
  secret      = google_secret_manager_secret.firebase_api_key.id
  secret_data = var.firebase_api_key
}

resource "google_secret_manager_secret_version" "firebase_app_id" {
  secret      = google_secret_manager_secret.firebase_app_id.id
  secret_data = var.firebase_app_id
}

resource "google_secret_manager_secret_version" "firebase_messaging_sender_id" {
  secret      = google_secret_manager_secret.firebase_messaging_sender_id.id
  secret_data = var.firebase_messaging_sender_id
}

resource "google_secret_manager_secret_version" "firebase_service_account" {
  secret      = google_secret_manager_secret.firebase_service_account.id
  secret_data = var.firebase_service_account_key_base64
}

# Variables for secrets
variable "firebase_api_key" {
  description = "Firebase API Key"
  type        = string
  sensitive   = true
}

variable "firebase_app_id" {
  description = "Firebase App ID"
  type        = string
  sensitive   = true
}

variable "firebase_messaging_sender_id" {
  description = "Firebase Messaging Sender ID"
  type        = string
  sensitive   = true
}

variable "firebase_service_account_key_base64" {
  description = "Firebase Service Account Key (Base64 encoded)"
  type        = string
  sensitive   = true
}

# Domain mapping (for custom domain)
resource "google_cloud_run_domain_mapping" "rentahuman" {
  location = var.region
  name     = "rentahuman.ai"

  metadata {
    namespace = var.project_id
  }

  spec {
    route_name = google_cloud_run_v2_service.rentahuman.name
  }

  depends_on = [google_cloud_run_v2_service.rentahuman]
}

# Outputs
output "service_url" {
  value       = google_cloud_run_v2_service.rentahuman.uri
  description = "Cloud Run service URL"
}

output "domain_mapping_status" {
  value       = google_cloud_run_domain_mapping.rentahuman.status
  description = "Domain mapping status"
}
