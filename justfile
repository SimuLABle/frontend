alias n := npm
npm +COMMAND='help':
    npm {{ COMMAND }}

alias r := run
run *COMMAND:
    npm run {{ COMMAND }}

alias i := install
[arg('LEGACY', long='legacy-peer-deps', short='L', value='--legacy-peer-deps')]
[arg('SAVE-DEV', long='save-dev', short='D', value='--save-dev')]
install SAVE-DEV='' LEGACY='' *PACKAGES:
    npm i {{ SAVE-DEV }} {{ LEGACY }} {{ PACKAGES }}

alias ng := angular
angular *COMMAND:
    npm run ng {{ COMMAND }}

alias b := build
build:
    npm run build

alias s := start
start:
    npm run start -- --host ${BIND_ADDR:-127.0.0.1} --port ${FRONTEND_PORT:-4200}

alias w := watch
watch:
    npm run watch

alias l := lint
lint:
    npm run lint

alias t := test
[arg('WATCH', long='watch', short='w', value='--watch=true')]
test WATCH='':
    npm run test -- --watch=false {{ WATCH }}
