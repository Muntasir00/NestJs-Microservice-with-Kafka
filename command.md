nest new eventflow-app
nest g app auth-service
nest g lib common
npm i --save @nestjs/microservices kafkajs
nest g lib kafka
npm add drizzle-orm pg
npm add drizzle-kit @types/pg -D
nest g lib database
npx drizzle-kit push
npm install bcrypt @nestjs/jwt @nestjs/passport passport passport-jwt
npm add @types/bcrypt @types/passport-jwt -D

db command,
npx drizzle-kit generate
npx drizzle-kit migrate

npm add @nestjs/axios axios

nest g mo auth --project api-gateway
nest g co auth --project api-gateway --no-spec
nest g s auth --project api-gateway --no-spec

npm install @nestjs/throttler
npm add @nestjs/mapped-types

nest g app events-service
nest g app tickets-service

npm add nodemailer
nest g app notification-service
