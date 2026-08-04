import { SERVICES_PORTS } from '@app/common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth(): string {
    return `API Gateway is running on PORT ${SERVICES_PORTS.API_GATEWAY}`;
  }
}
