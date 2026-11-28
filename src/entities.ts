
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';

import type { Relation } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  userId: number;

  @Column({ length: 100 })
  fullName: string;

  @Column({ unique: true, length: 120 })
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({ default: 'staff' })
  role: string;

  @Column({ default: 'active' })
  accountStatus: string;
}

@Entity('medicines')
export class Medicine {
  @PrimaryGeneratedColumn()
  medicineId: number;

  @Column({ length: 100 })
  medicineName: string;

  @Column({ length: 100 })
  genericName: string;

  @Column({ length: 40 })
  dosage: string;

  @Column({ length: 30 })
  unit: string;

  @Column({ type: 'int', default: 10 })
  reorderLevel: number;

  @Column({ type: 'date' })
  expiryDate: string;

  @OneToOne(() => Inventory, i => i.medicine, {
    cascade: true,
  })
  inventory: Relation<Inventory>;
}

@Entity('inventories')
export class Inventory {
  @PrimaryGeneratedColumn()
  inventoryId: number;

  @OneToOne(() => Medicine, m => m.inventory, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  medicine: Relation<Medicine>;

  @Column({ type: 'int', default: 0 })
  quantityOnHand: number;

  @Column({
    type: 'datetime',
    default: () => 'CURRENT_TIMESTAMP',
  })
  lastUpdated: Date;
}

@Entity('stock_transactions')
export class StockTransaction {
  @PrimaryGeneratedColumn()
  transactionId: number;

  @ManyToOne(() => Medicine, { onDelete: 'SET NULL', nullable: true })
  medicine: Relation<Medicine> | null;

  @Column({ type: 'int', nullable: true })
  originalMedicineId: number | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  medicineNameSnapshot: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  dosageSnapshot: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  user: Relation<User>;

  @Column()
  transactionType: string;

  @Column({ type: 'int' })
  quantity: number;

  @CreateDateColumn()
  transactionDate: Date;

  @Column({ type: 'varchar', length: 255, default: '' })
  remarks: string;
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn()
  notificationId: number;

  @ManyToOne(() => Medicine, { onDelete: 'CASCADE' })
  medicine: Relation<Medicine>;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: Relation<User>;

  @Column()
  notificationType: string;

  @Column()
  message: string;

  @CreateDateColumn()
  notificationDate: Date;

  @Column({ default: false })
  isRead: boolean;
}
