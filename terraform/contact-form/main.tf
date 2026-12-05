# Contact form for attilde.com: a public Lambda function URL that checks the
# message and emails it to hello@attilde.com through SES. Separate state from
# the website stack so this can never touch S3/CloudFront.

terraform {
  required_version = ">= 1.6"
  required_providers {
    aws     = { source = "hashicorp/aws", version = "~> 6.0" }
    archive = { source = "hashicorp/archive", version = "~> 2.7" }
  }
  backend "s3" {
    bucket = "maiyuki-tfstate-bucket"
    key    = "static-webpage/attilde-contact-form"
    region = "eu-north-1"
  }
}

provider "aws" {
  region = "eu-north-1"
  default_tags {
    tags = { Description = "Managed by terraform", Project = "attilde-contact-form" }
  }
}

locals {
  domain          = "attilde.com"
  recipient       = "hello@attilde.com"
  sender          = "Attilde webbformulär <formular@attilde.com>"
  allowed_origins = ["https://attilde.com", "https://www.attilde.com"]
}

# --- SES: send as attilde.com (DKIM records only; Google Workspace mail is untouched)

data "aws_route53_zone" "site" {
  name = local.domain
}

resource "aws_sesv2_email_identity" "domain" {
  email_identity = local.domain
}

resource "aws_route53_record" "dkim" {
  count   = 3
  zone_id = data.aws_route53_zone.site.zone_id
  name    = "${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}._domainkey.${local.domain}"
  type    = "CNAME"
  ttl     = 1800
  records = ["${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}.dkim.amazonses.com"]
}

# --- Lambda

data "archive_file" "function" {
  type        = "zip"
  source_dir  = "${path.module}/function"
  output_path = "${path.module}/.build/function.zip"
}

resource "aws_iam_role" "function" {
  name = "attilde-contact-form"
  assume_role_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Allow", Principal = { Service = "lambda.amazonaws.com" }, Action = "sts:AssumeRole" }]
  })
}

resource "aws_iam_role_policy" "function" {
  role = aws_iam_role.function.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = "ses:SendEmail", Resource = aws_sesv2_email_identity.domain.arn },
      { Effect = "Allow", Action = ["logs:CreateLogStream", "logs:PutLogEvents"], Resource = "${aws_cloudwatch_log_group.function.arn}:*" },
    ]
  })
}

# No personal data is logged, and what is logged is kept two weeks.
resource "aws_cloudwatch_log_group" "function" {
  name              = "/aws/lambda/attilde-contact-form"
  retention_in_days = 14
}

resource "aws_lambda_function" "function" {
  function_name    = "attilde-contact-form"
  role             = aws_iam_role.function.arn
  runtime          = "nodejs22.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.function.output_path
  source_code_hash = data.archive_file.function.output_base64sha256
  timeout          = 10
  memory_size      = 256
  environment {
    variables = {
      RECIPIENT       = local.recipient
      SENDER          = local.sender
      ALLOWED_ORIGINS = join(",", local.allowed_origins)
    }
  }
  depends_on = [aws_cloudwatch_log_group.function]
}

resource "aws_lambda_function_url" "function" {
  function_name      = aws_lambda_function.function.function_name
  authorization_type = "NONE"
  cors {
    allow_origins = local.allowed_origins
    allow_methods = ["POST"]
    allow_headers = ["content-type"]
    max_age       = 86400
  }
}

resource "aws_lambda_permission" "url" {
  statement_id           = "public-function-url"
  action                 = "lambda:InvokeFunctionUrl"
  function_name          = aws_lambda_function.function.function_name
  principal              = "*"
  function_url_auth_type = "NONE"
}

resource "aws_lambda_permission" "invoke" {
  statement_id             = "public-function-url-invoke"
  action                   = "lambda:InvokeFunction"
  function_name            = aws_lambda_function.function.function_name
  principal                = "*"
  invoked_via_function_url = true
}

output "form_endpoint" {
  value = aws_lambda_function_url.function.function_url
}
