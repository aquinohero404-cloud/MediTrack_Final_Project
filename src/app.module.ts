
import { Module, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule, AuthService } from './auth';

import {
  User,
  Medicine,
  Inventory,
  StockTransaction,
  Notification,
} from './entities';

import {
  ResourceController,
  ResourceService,
} from './resources';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST') || '127.0.0.1',
        port: Number(config.get('DB_PORT') || 3307),
        username: config.get<string>('DB_USER') || 'root',
        password: config.get<string>('DB_PASSWORD') || '',
        database: config.get<string>('DB_NAME') || 'meditrack',
        entities: [
          User,
          Medicine,
          Inventory,
          StockTransaction,
          Notification,
        ],
        synchronize: true,
      }),
    }),

    TypeOrmModule.forFeature([
      User,
      Medicine,
      Inventory,
      StockTransaction,
      Notification,
    ]),

    AuthModule,
  ],

  controllers: [ResourceController],
  providers: [ResourceService],
})
export class AppModule implements OnApplicationBootstrap {
  constructor(private auth: AuthService) {}

  async onApplicationBootstrap() {
    await this.auth.seed();
  }
}
