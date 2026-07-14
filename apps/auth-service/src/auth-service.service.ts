import { KAFKA_SERVICE, KAFKA_TOPICS } from '@app/kafka';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';

@Injectable()
export class AuthServiceService implements OnModuleInit {
  constructor(
    @Inject(KAFKA_SERVICE) private readonly KafkaClient: ClientKafka,
  ) {}

  async onModuleInit() {
    //connect to kafka when module initialization
    await this.KafkaClient.connect();
  }

  getHello(): string {
    return 'Hello world:';
  }

  simulateUserRegistration(email: string) {
    this.KafkaClient.emit(KAFKA_TOPICS.USER_REGISTERED, {
      email,
      timestamp: new Date().toISOString(),
    });

    return { message: `User registered: ${email}` };
  }
}
