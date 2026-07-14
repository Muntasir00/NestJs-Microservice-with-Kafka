nest new eventflow-app
nest g app auth-service
nest g lib common
npm i --save @nestjs/microservices kafkajs
nest g lib kafka
npm add drizzle-orm pg
npm add drizzle-kit @types/pg -D
nest g lib database
npx drizzle-kit push
