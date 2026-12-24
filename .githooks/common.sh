# Git doesn't copy hook settings when you clone. In a new clone, run:
#   git config core.hooksPath .githooks

# Git apps with a window don't read the shell's PATH.
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"

config="$(git rev-parse --show-toplevel)/.gitleaks.toml"

if ! command -v gitleaks >/dev/null; then
  echo "Stopped: gitleaks isn't installed, so nothing can check for secrets." >&2
  echo "Get it from https://github.com/gitleaks/gitleaks/releases" >&2
  exit 1
fi

# Reads file names, one per line. Fails if any should never be public.
check_names() {
  local found
  found=$(
    grep -iE \
      -e '(^|/)\.env[^/]*(/|$)' \
      -e '\.(pem|key|p8|p12|pfx|jks|keystore|tfplan|dump)$' \
      -e '\.tfstate' \
      -e '\.tfvars(\.json)?$' \
      -e '(^|/)id_(rsa|ed25519|ecdsa)$' \
      -e '(^|/)client_secret[^/]*\.json$' \
      -e '(^|/)(credentials(\.json)?|\.pgpass)$' \
      -e '(^|/)\.aws/' |
      grep -vE '(^|/)\.env\.example$' |
      sort -u
  ) || true # grep fails when it finds nothing
  [ -z "$found" ] && return 0
  echo "Stopped: these files should never be in a public repository:" >&2
  echo "$found" | sed 's/^/  /' >&2
  return 1
}
