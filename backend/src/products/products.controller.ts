import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from 'src/auth/guards/permissions.guard';
import { RequirePermissions } from 'src/auth/decorators/permissions.decorator';
import { Permission } from 'src/auth/permissions/permissions';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@ApiTags('products')
@ApiBearerAuth()
@Controller('products')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @RequirePermissions(Permission.PRODUCTS_VIEW)
  @ApiOperation({ summary: 'Search and page catalogue items' })
  @ApiQuery({ name: 'search', required: false, description: 'Search by item, SKU, or category' })
  @ApiQuery({ name: 'categoryId', required: false, type: Number })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by category name' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: '1–100; defaults to 20' })
  findAll(@Query() query: ProductsQueryDto) {
    return this.productsService.findAll(query);
  }

  @Get('low-stock')
  @RequirePermissions(Permission.PRODUCTS_VIEW)
  @ApiOperation({ summary: 'Get active products with low stock' })
  @ApiQuery({ name: 'threshold', required: false, type: Number })
  findLowStock(@Query('threshold') threshold?: number) {
    return this.productsService.findLowStock(threshold ? Number(threshold) : 5);
  }

  @Get(':id')
  @RequirePermissions(Permission.PRODUCTS_VIEW)
  @ApiOperation({ summary: 'Get a catalogue item by ID, including inactive items' })
  @ApiResponse({ status: 404, description: 'Product not found.' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Post()
  @RequirePermissions(Permission.PRODUCTS_CREATE)
  @ApiOperation({ summary: 'Create a catalogue item' })
  create(@Req() req: { user: { id: number } }, @Body() dto: CreateProductDto) {
    return this.productsService.create(dto, req.user);
  }

  @Patch(':id')
  @RequirePermissions(Permission.PRODUCTS_UPDATE)
  @ApiOperation({ summary: 'Update catalogue item details' })
  update(
    @Req() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productsService.update(id, dto, req.user);
  }

  @Patch(':id/deactivate')
  @RequirePermissions(Permission.PRODUCTS_DELETE)
  @ApiOperation({ summary: 'Deactivate a catalogue item' })
  disable(@Req() req: { user: { id: number } }, @Param('id', ParseIntPipe) id: number) {
    return this.productsService.disable(id, req.user);
  }

  @Delete(':id')
  @RequirePermissions(Permission.PRODUCTS_DELETE)
  @ApiOperation({ summary: 'Delete an item without sales or stock movement history' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.removeOne(id);
  }
}
