import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Req,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { CreateReturnDto } from './dto/create-return.dto';
import { CreateSaleDto } from './dto/create-sale.dto';

@ApiTags('sales')
@ApiBearerAuth()
@Controller('sales')
@UseGuards(JwtAuthGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @ApiOperation({ summary: 'Record a new sale' })
  @ApiBody({ type: CreateSaleDto })
  recordSale(@Req() req, @Body() body: CreateSaleDto) {
    return this.salesService.recordSale(req.user, body.productId, body.quantity);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get overall sales summary (revenue, cost, profit)' })
  summary() {
    return this.salesService.summary();
  }

  @Get('summary/by-product')
  @ApiOperation({ summary: 'Get sales summary grouped by product' })
  summaryByProduct() {
    return this.salesService.summaryByProduct();
  }

  @Get(':id/receipt')
  @ApiOperation({ summary: 'Get receipt for a specific sale' })
  getReceipt(@Param('id', ParseIntPipe) id: number, @Req() req) {
    return this.salesService.getReceipt(id, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all sales (Admin: all, Attendant: own)' })
  findAll(@Req() req) {
    return this.salesService.findAll(req.user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a sale record (permanently removes, restores stock)' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.salesService.remove(id);
  }

  @Post(':id/return')
  @ApiOperation({ summary: 'Process a return/refund for a sale (restores stock)' })
  @ApiBody({ type: CreateReturnDto, required: false })
  returnSale(
    @Req() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateReturnDto,
  ) {
    return this.salesService.returnSale(req.user, id, dto);
  }
}