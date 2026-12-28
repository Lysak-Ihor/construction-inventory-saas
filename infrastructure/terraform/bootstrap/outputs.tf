output "state_bucket" {
  description = "Name of the S3 bucket that stores Terraform state."
  value       = aws_s3_bucket.state.bucket
}

output "aws_account_id" {
  description = "Account the state bucket lives in."
  value       = data.aws_caller_identity.current.account_id
}
