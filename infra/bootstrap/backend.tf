terraform {
  backend "s3" {
    bucket       = "thesoyboys-tofu-state"
    key          = "bootstrap/terraform.tfstate"
    region       = "eu-west-2"
    profile      = "ferment"
    use_lockfile = true
  }
}
