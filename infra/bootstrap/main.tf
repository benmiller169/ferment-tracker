variable "aws_account_id" {
  description = "The only AWS account OpenTofu may change. Set it in terraform.tfvars, which Git ignores."
  type        = string
}

provider "aws" {
  profile             = "ferment"
  region              = "eu-west-2"
  allowed_account_ids = [var.aws_account_id]
}

resource "aws_s3_bucket" "state" {
  bucket = "thesoyboys-tofu-state"
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id

  versioning_configuration {
    status = "Enabled"
  }
}
