# nomad-secrets-provider-bitwarden
Simple node + bash script to pull down secrets for use in Hashicorp Nomad

## General Install Instructions

### Pre-requisites
- Node 24+ - installed (anything that runs native Typescript really)
- Bitwarden Secrets Manager
- Hashicorp Nomad

1)  Install script + .env + bws.sh script in your Nomad client's plugin's secrets directory

By default this is:
(client machine)/opt/nomad/common_plugin_dir/secrets/
Additional References
  -  https://developer.hashicorp.com/nomad/docs/configuration/client#common_plugin_dir
  -  https://developer.hashicorp.com/nomad/plugins/author/secret-provider#specification

2) Restart Nomad Client

3) Access secret via secret block such as
```hcl
job "docs" {
  group "example" {
    task "server" {
      env {
        COOL_BWS_SECRET="${secrets.my_cool_bws_secret}"
      }

      secret "my_cool_bws_secret" {
        provider = "bws"
        path     = "bitwarden_secret_id"
        config {
          # app_id
          # optional others
        }
      }
    }
  }
}

```


