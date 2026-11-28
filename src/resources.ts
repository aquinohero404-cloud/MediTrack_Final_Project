
import {
  Injectable,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import {
  IsString,
  IsEmail,
  IsInt,
  Min,
  IsDateString,
  IsOptional,
  IsIn,
  MinLength,
} from 'class-validator';

import * as bcrypt from 'bcryptjs';

import {
  User,
  Medicine,
  Inventory,
  StockTransaction,
  Notification,
} from './entities';

import { JwtGuard, AdminGuard } from './auth';

// USER DTO

class UserDto {
  @IsString()
  fullName: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsIn(['admin', 'pharmacist', 'staff'])
  role: string;
}

class UserPatch {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsIn(['active', 'inactive'])
  accountStatus?: string;

  @IsOptional()
  @IsIn(['admin', 'pharmacist', 'staff'])
  role?: string;
}

// MEDICINE DTO

class MedicineDto {
  @IsString()
  medicineName: string;

  @IsString()
  genericName: string;

  @IsString()
  dosage: string;

  @IsString()
  unit: string;

  @IsInt()
  @Min(0)
  reorderLevel: number;

  @IsDateString()
  expiryDate: string;
}

class MedicinePatch {
  @IsOptional()
  @IsString()
  medicineName?: string;

  @IsOptional()
  @IsString()
  genericName?: string;

  @IsOptional()
  @IsString()
  dosage?: string;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  reorderLevel?: number;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}

// STOCK DTO

class StockDto {
  @IsInt()
  @Min(1)
  medicineId: number;

  @IsIn(['IN', 'OUT'])
  transactionType: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsOptional()
  @IsString()
  remarks?: string;
}

class StockPatch {
  @IsInt()
  @Min(0)
  quantityOnHand: number;
}

// RESOURCE SERVICE

@Injectable()
export class ResourceService {
  constructor(
    @InjectRepository(User)
    public users: Repository<User>,

    @InjectRepository(Medicine)
    public medicines: Repository<Medicine>,

    @InjectRepository(Inventory)
    public inventory: Repository<Inventory>,

    @InjectRepository(StockTransaction)
    public transactions: Repository<StockTransaction>,

    @InjectRepository(Notification)
    public notifications: Repository<Notification>,

    public ds: DataSource,
  ) {}

  async get<T>(
    repo: Repository<T>,
    id: number,
    key: string,
    relations: string[] = [],
  ) {
    const result = await repo.findOne({
      where: { [key]: id } as any,
      relations,
    });

    if (!result) {
      throw new NotFoundException('Record not found');
    }

    return result;
  }

  // AUTOMATIC STOCK TRANSACTION AND INVENTORY UPDATE

  async recordStock(dto: StockDto, userId: number) {
    return this.ds.transaction(async manager => {
      if (
        !Number.isInteger(dto.quantity) ||
        dto.quantity < 1
      ) {
        throw new BadRequestException('Invalid quantity');
      }

      if (!['IN', 'OUT'].includes(dto.transactionType)) {
        throw new BadRequestException(
          'Invalid transaction type',
        );
      }

      const med = await manager.findOne(Medicine, {
        where: {
          medicineId: dto.medicineId,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!med) {
        throw new NotFoundException('Medicine not found');
      }

      const inv = await manager.findOne(Inventory, {
        where: {
          medicine: {
            medicineId: dto.medicineId,
          },
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!inv) {
        throw new NotFoundException('Inventory not found');
      }

      const delta =
        dto.transactionType === 'IN'
          ? dto.quantity
          : -dto.quantity;

      const newQuantity =
        Number(inv.quantityOnHand) + delta;

      if (newQuantity < 0) {
        throw new BadRequestException('Insufficient stock');
      }

      const updatedAt = new Date();

      // DIRECT INVENTORY UPDATE

      const updateResult = await manager.update(
        Inventory,
        {
          inventoryId: inv.inventoryId,
        },
        {
          quantityOnHand: newQuantity,
          lastUpdated: updatedAt,
        },
      );

      if (updateResult.affected !== 1) {
        throw new ConflictException(
          'Inventory update failed',
        );
      }

      // VERIFY UPDATED INVENTORY

      const updatedInventory = await manager.findOne(
        Inventory,
        {
          where: {
            inventoryId: inv.inventoryId,
          },
        },
      );

      if (
        !updatedInventory ||
        Number(updatedInventory.quantityOnHand) !==
          newQuantity
      ) {
        throw new ConflictException(
          'Inventory quantity verification failed',
        );
      }

      const user = await manager.findOneByOrFail(User, {
        userId,
      });

      // SAVE TRANSACTION HISTORY

      const transaction = await manager.save(
        StockTransaction,
        manager.create(StockTransaction, {
          medicine: med,
          originalMedicineId: med.medicineId,
          medicineNameSnapshot: med.medicineName,
          dosageSnapshot: med.dosage,
          user,
          transactionType: dto.transactionType,
          quantity: dto.quantity,
          remarks: dto.remarks || '',
        }),
      );

      // AUTOMATIC LOW-STOCK NOTIFICATION

      if (newQuantity <= med.reorderLevel) {
        await manager.save(
          Notification,
          manager.create(Notification, {
            medicine: med,
            user,
            notificationType: 'LOW_STOCK',
            message:
              `${med.medicineName} has ` +
              `${newQuantity} remaining.`,
          }),
        );
      }

      return transaction;
    });
  }
}

// RESOURCE CONTROLLER

@UseGuards(JwtGuard)
@Controller()
export class ResourceController {
  constructor(private s: ResourceService) {}

  private id(x: string) {
    const n = Number(x);

    if (!Number.isInteger(n) || n < 1) {
      throw new BadRequestException('Invalid ID');
    }

    return n;
  }

  // HEALTH CHECK

  @Get('health')
  health() {
    return {
      status: 'ok',
    };
  }

  // USER MANAGEMENT

  @Get('users')
  @UseGuards(AdminGuard)
  async users() {
    return {
      data: await this.s.users.find(),
    };
  }

  @Get('users/:id')
  @UseGuards(AdminGuard)
  async user(@Param('id') id: string) {
    const u = await this.s.get(
      this.s.users,
      this.id(id),
      'userId',
    );

    delete (u as any).passwordHash;

    return {
      data: u,
    };
  }

  @Post('users')
  @UseGuards(AdminGuard)
  async addUser(@Body() d: UserDto) {
    if (
      await this.s.users.exists({
        where: {
          email: d.email,
        },
      })
    ) {
      throw new ConflictException('Email exists');
    }

    const u = await this.s.users.save(
      this.s.users.create({
        fullName: d.fullName,
        email: d.email,
        role: d.role,
        passwordHash: await bcrypt.hash(d.password, 12),
      }),
    );

    return {
      data: {
        userId: u.userId,
        fullName: u.fullName,
        email: u.email,
        role: u.role,
      },
    };
  }

  @Patch('users/:id')
  @UseGuards(AdminGuard)
  async updateUser(
    @Param('id') id: string,
    @Body() d: UserPatch,
  ) {
    const u = await this.s.get(
      this.s.users,
      this.id(id),
      'userId',
    );

    Object.assign(u, d);

    const saved = await this.s.users.save(u);

    delete (saved as any).passwordHash;

    return {
      data: saved,
    };
  }

  @Delete('users/:id')
  @UseGuards(AdminGuard)
  async deleteUser(@Param('id') id: string) {
    const u = await this.s.get(
      this.s.users,
      this.id(id),
      'userId',
    );

    await this.s.users.remove(u);

    return {
      deleted: true,
    };
  }

  // MEDICINE MANAGEMENT

  @Get('medicines')
  async medicines(@Query('search') search?: string) {
    const qb = this.s.medicines
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.inventory', 'inventory');

    if (search) {
      qb.where(
        'm.medicineName LIKE :q OR m.genericName LIKE :q',
        {
          q: `%${search}%`,
        },
      );
    }

    return {
      data: await qb.getMany(),
    };
  }

  @Get('medicines/:id')
  async medicine(@Param('id') id: string) {
    return {
      data: await this.s.get(
        this.s.medicines,
        this.id(id),
        'medicineId',
        ['inventory'],
      ),
    };
  }

  @Post('medicines')
  @UseGuards(AdminGuard)
  async addMedicine(@Body() d: MedicineDto) {
    return {
      data: await this.s.ds.transaction(
        async manager => {
          const m = await manager.save(
            Medicine,
            manager.create(Medicine, d),
          );

          await manager.save(
            Inventory,
            manager.create(Inventory, {
              medicine: m,
              quantityOnHand: 0,
            }),
          );

          return m;
        },
      ),
    };
  }

  @Patch('medicines/:id')
  @UseGuards(AdminGuard)
  async updateMedicine(
    @Param('id') id: string,
    @Body() d: MedicinePatch,
  ) {
    const m = await this.s.get(
      this.s.medicines,
      this.id(id),
      'medicineId',
    );

    return {
      data: await this.s.medicines.save(
        Object.assign(m, d),
      ),
    };
  }

  @Delete('medicines/:id')
  @UseGuards(AdminGuard)
  async deleteMedicine(@Param('id') id: string, @Req() req) {
    const medicineId = this.id(id);
    return this.s.ds.transaction(async manager => {
      const m = await manager.findOne(Medicine, {
        where: { medicineId }, lock: { mode: 'pessimistic_write' },
      });
      if (!m) throw new NotFoundException('Medicine not found');
      const inv = await manager.findOne(Inventory, {
        where: { medicine: { medicineId } }, lock: { mode: 'pessimistic_write' },
      });
      // Preserve existing history before the foreign key becomes NULL.
      const rows = await manager.find(StockTransaction, { where: { medicine: { medicineId } } });
      for (const row of rows) {
        await manager.update(StockTransaction, row.transactionId, {
          originalMedicineId: row.originalMedicineId ?? medicineId,
          medicineNameSnapshot: row.medicineNameSnapshot ?? m.medicineName,
          dosageSnapshot: row.dosageSnapshot ?? m.dosage,
        });
      }
      const remaining = inv?.quantityOnHand ?? 0;
      if (remaining > 0) {
        await manager.save(StockTransaction, manager.create(StockTransaction, {
          medicine: m, originalMedicineId: medicineId,
          medicineNameSnapshot: m.medicineName, dosageSnapshot: m.dosage,
          user: { userId: req.user.sub }, transactionType: 'OUT', quantity: remaining,
          remarks: 'Inventory removed on permanent medicine deletion (not a sale)',
        }));
      }
      await manager.delete(Medicine, medicineId);
      return { deleted: true, removedStock: remaining };
    });
  }

  // INVENTORY MANAGEMENT

  @Get('inventories')
  async inventories() {
    return {
      data: await this.s.inventory.find({
        relations: ['medicine'],
      }),
    };
  }

  @Get('inventories/:id')
  async inventory(@Param('id') id: string) {
    return {
      data: await this.s.get(
        this.s.inventory,
        this.id(id),
        'inventoryId',
        ['medicine'],
      ),
    };
  }

  @Patch('inventories/:id')
  @UseGuards(AdminGuard)
  async adjust(
    @Param('id') id: string,
    @Body() d: StockPatch,
    @Req() req,
  ) {
    const inv = await this.s.get(
      this.s.inventory,
      this.id(id),
      'inventoryId',
      ['medicine'],
    );

    const delta =
      d.quantityOnHand - inv.quantityOnHand;

    if (delta === 0) {
      return {
        data: inv,
      };
    }

    await this.s.recordStock(
      {
        medicineId: inv.medicine.medicineId,
        transactionType: delta > 0 ? 'IN' : 'OUT',
        quantity: Math.abs(delta),
        remarks: 'Inventory adjustment',
      },
      req.user.sub,
    );

    return {
      data: await this.s.get(
        this.s.inventory,
        inv.inventoryId,
        'inventoryId',
        ['medicine'],
      ),
    };
  }

  // STOCK TRANSACTIONS

  @Get('stock-transactions')
  async transactions() {
    return {
      data: await this.s.transactions
        .find({
          relations: ['medicine', 'user'],
          order: {
            transactionId: 'DESC',
          },
        })
        .then(rows =>
          rows.map(x => ({
            ...x,
            user: {
              userId: x.user.userId,
              fullName: x.user.fullName,
            },
          })),
        ),
    };
  }

  @Get('stock-transactions/:id')
  async transaction(@Param('id') id: string) {
    const x = await this.s.get(
      this.s.transactions,
      this.id(id),
      'transactionId',
      ['medicine', 'user'],
    );

    return {
      data: {
        ...x,
        user: {
          userId: x.user.userId,
          fullName: x.user.fullName,
        },
      },
    };
  }

  @Post('stock-transactions')
  async addTransaction(
    @Body() d: StockDto,
    @Req() req,
  ) {
    return {
      data: await this.s.recordStock(
        d,
        req.user.sub,
      ),
    };
  }

  // NOTIFICATIONS

  @Get('notifications')
  async notifications(@Req() req) {
    return {
      data: await this.s.notifications.find({
        where: {
          user: {
            userId: req.user.sub,
          },
        },
        relations: ['medicine'],
        order: {
          notificationId: 'DESC',
        },
      }),
    };
  }

  @Get('notifications/:id')
  async notification(
    @Param('id') id: string,
    @Req() req,
  ) {
    const n = await this.s.get(
      this.s.notifications,
      this.id(id),
      'notificationId',
      ['user', 'medicine'],
    );

    if (n.user.userId !== req.user.sub) {
      throw new NotFoundException();
    }

    return {
      data: {
        notificationId: n.notificationId,
        message: n.message,
        isRead: n.isRead,
        medicine: n.medicine,
      },
    };
  }

  @Patch('notifications/:id')
  async markRead(
    @Param('id') id: string,
    @Req() req,
  ) {
    const n = await this.s.get(
      this.s.notifications,
      this.id(id),
      'notificationId',
      ['user'],
    );

    if (n.user.userId !== req.user.sub) {
      throw new NotFoundException();
    }

    n.isRead = true;

    await this.s.notifications.save(n);

    return {
      data: {
        notificationId: n.notificationId,
        isRead: n.isRead,
      },
    };
  }

  // REPORTS

  @Get('reports/low-stock')
  async lowStock() {
    const inventories = await this.s.inventory.find({
      relations: ['medicine'],
    });

    return {
      data: inventories.filter(
        i =>
          i.quantityOnHand <= i.medicine.reorderLevel,
      ),
    };
  }

  @Get('reports/summary')
  async summary() {
    const inventories = await this.s.inventory.find({
      relations: ['medicine'],
    });

    return {
      data: {
        medicines: await this.s.medicines.count(),
        users: await this.s.users.count(),
        stockTransactions:
          await this.s.transactions.count(),
        lowStock: inventories.filter(
          i =>
            i.quantityOnHand <=
            i.medicine.reorderLevel,
        ).length,
      },
    };
  }
}
