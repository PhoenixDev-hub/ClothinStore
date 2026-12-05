import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Admin } from '../common/guards/decorators/admin.decorator';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@ApiTags('admin-categories')
@Controller('admin/categories')
export class AdminCategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Admin()
  @Get()
  @ApiOperation({
    summary: 'Lista todas as categorias para o admin',
    description:
      'Inclui categorias inativas e vazias, com contagem de todos os produtos.',
  })
  @ApiOkResponse({ description: 'Todas as categorias' })
  findAll() {
    return this.categoriesService.findAllAdmin();
  }

  @Admin()
  @Post()
  @ApiOperation({ summary: 'Cria categoria' })
  @ApiCreatedResponse({ description: 'Categoria criada' })
  @ApiConflictResponse({ description: 'Slug já em uso' })
  create(@Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(dto);
  }

  @Admin()
  @Put(':id')
  @ApiOperation({ summary: 'Atualiza categoria' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ description: 'Categoria atualizada' })
  @ApiNotFoundResponse({ description: 'Categoria não encontrada' })
  @ApiConflictResponse({ description: 'Slug já em uso' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.update(id, dto);
  }

  @Admin()
  @Delete(':id')
  @ApiOperation({ summary: 'Remove categoria' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ description: 'Categoria removida' })
  @ApiNotFoundResponse({ description: 'Categoria não encontrada' })
  @ApiConflictResponse({ description: 'Categoria possui produtos' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.categoriesService.remove(id);
  }
}
