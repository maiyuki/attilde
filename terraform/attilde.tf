module "attilde_static_website" {
  source = "git@github.com:maiyuki/s3-static-website.git?ref=master"
  region = "eu-north-1"
  name_prefix = "attilde"
  website_domain_name = "attilde.com"
  comment_for_cloudfront_website = "Managed by terraform"
  tags = {
      Description = "Managed by terraform"
  }
}

# GDPR: access logs contain IP addresses, so they are kept for 90 days only.
# The bucket is versioned, so old versions and delete markers are cleaned up too.
resource "aws_s3_bucket_lifecycle_configuration" "logs" {
  bucket = "logs.attilde.com"

  rule {
    id     = "delete-logs-after-90-days"
    status = "Enabled"
    filter {}
    expiration {
      days = 90
    }
    noncurrent_version_expiration {
      noncurrent_days = 1
    }
    abort_incomplete_multipart_upload {
      days_after_initiation = 1
    }
  }

  rule {
    id     = "remove-expired-delete-markers"
    status = "Enabled"
    filter {}
    expiration {
      expired_object_delete_marker = true
    }
  }
}

# The rule was first created with the AWS CLI; this brings it under Terraform on the next apply.
import {
  to = aws_s3_bucket_lifecycle_configuration.logs
  id = "logs.attilde.com"
}
