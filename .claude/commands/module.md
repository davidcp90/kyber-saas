Scaffold a complete NestJS backend module named "$ARGUMENTS".

Create all files under `backend/src/$ARGUMENTS/`:

## Files to create

### `$ARGUMENTS.module.ts`
```typescript
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { $NameController } from './$ARGUMENTS.controller';
import { $NameService } from './$ARGUMENTS.service';

@Module({
  imports: [PrismaModule],
  controllers: [$NameController],
  providers: [$NameService],
  exports: [$NameService],
})
export class $NameModule {}
```

### `$ARGUMENTS.controller.ts`
- Use `@Controller('api/v1/$ARGUMENTS')`
- Implement standard CRUD: `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`
- Inject and delegate to `$NameService`
- Include JSDoc comments on each endpoint

### `$ARGUMENTS.service.ts`
- Inject `PrismaService` via constructor
- Implement methods matching the controller: `findAll()`, `findOne(id)`, `create(dto)`, `update(id, dto)`, `remove(id)`
- Use async/await throughout

### `dto/create-$ARGUMENTS.dto.ts`
- Define `Create$NameDto` class with typed fields based on the feature context
- Add validation decorators if `class-validator` is available

### `dto/update-$ARGUMENTS.dto.ts`
```typescript
import { PartialType } from '@nestjs/mapped-types';
import { Create$NameDto } from './create-$ARGUMENTS.dto';
export class Update$NameDto extends PartialType(Create$NameDto) {}
```

## Wire up

After creating the module files, import `$NameModule` in `backend/src/app.module.ts` under the `imports` array.

## After completing

Print all files created with their paths and confirm that `app.module.ts` was updated.
