

set -Eeuo pipefail
dir="$(cd -P -- "$(dirname -- "$0")" && pwd -P)"

if [[ $@ != *"keep"* ]]; then
  rm -rf built
fi

if [[ $@ == *"war"* ]]; then
  cd "$dir"
  cd backend
  if [[ $@ == *"staging"* ]]; then
    mvn clean install -Dspring.profiles.active=staging
  else
    mvn clean install -Dspring.profiles.active=prod
  fi
fi

if [[ $@ == *"zip"* ]]; then
  cd "$dir"
  cd web-frontend
  rm -rf built
  if [[ $@ == *"staging"* ]]; then
    export NODE_ENV=test
  fi
  npm run build
  cd built
  x=`ls -d */ | head -n 1 | sed 's#/##'`
  zip -r -9 -qdg "$x.zip" $x
  rm -rf "$x"
fi

cd "$dir"
echo

if [[ $@ == *"war"* ]]; then
  mkdir -p built && mv backend/target/*.war built/
  echo "✔ built: WAR $([[ $@ == *"staging"* ]] && echo '(staging)' || echo '(prod)')"
fi

if [[ $@ == *"zip"* ]]; then
  mkdir -p built && mv web-frontend/built/*.zip built/
  rm -rf web-frontend/built
  echo "✔ built: ZIP $([[ $@ == *"staging"* ]] && echo '(staging)' || echo '(prod)')"
fi

if [[ $@ == *"war"* || $@ == *"zip"* ]]; then
    if [[ -x "$(command -v nautilus)" ]]; then
      nautilus built &> /dev/null
    elif [[ -x "$(command -v explorer.exe)" ]]; then
      start built &> /dev/null
    fi
fi
