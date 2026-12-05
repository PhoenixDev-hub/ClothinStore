import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Lista o catálogo público de categorias',
    description:
      'Retorna apenas categorias ativas que possuem ao menos um produto ativo. A contagem considera somente produtos ativos.',
  })
  @ApiOkResponse({ description: 'Categorias públicas com contagem ativa' })
  findAll() {
    return this.categoriesService.findAllPublic();
  }
}
