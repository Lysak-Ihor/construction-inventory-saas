variable "name" {
  description = "Repository name."
  type        = string
}

variable "force_delete" {
  description = "Delete the repository on destroy even if it still holds images."
  type        = bool
  default     = false
}

variable "keep_images" {
  description = "Number of images kept by the lifecycle policy."
  type        = number
  default     = 10
}

variable "tags" {
  description = "Extra tags for the repository."
  type        = map(string)
  default     = {}
}
