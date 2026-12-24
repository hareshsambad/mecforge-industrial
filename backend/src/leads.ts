import {
  BadRequestException, Body, Controller, Delete, Get, HttpException, Inject, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards, ValidationPipe,
} from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsIn, IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';
import { SessionGuard } from './auth.js';
import { Db } from './db.js';

export const STATUSES = ['new', 'pending', 'fulfilled', 'shipped', 'complete'] as const;
const FIELDS = ['name', 'country', 'phone', 'email', 'piston', 'quantity', 'engine', 'sizes', 'message', 'notes'] as const;
type Field = (typeof FIELDS)[number];
const PAGE = 50;

const Text = (max: number): PropertyDecorator => (target, key) => {
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))(target, key);
  IsOptional()(target, key);
  IsString()(target, key);
  MaxLength(max)(target, key as string);
};

class LeadDto {
  @Text(120) name?: string;
  @Text(80) country?: string;
  @Text(60) phone?: string;
  @Text(160) email?: string;
  @Text(160) piston?: string;
  @Text(60) quantity?: string;
  @Text(160) engine?: string;
  @Text(300) sizes?: string;
  @Text(3000) message?: string;
}
class WebsiteLeadDto extends LeadDto {
  @IsOptional() @IsIn(['website', 'whatsapp']) source?: string;
  /** Hidden on the page. Only bots fill it in. */
  @IsOptional() @IsString() @MaxLength(200) website?: string;
}
class PanelLeadDto extends LeadDto {
  @Text(5000) notes?: string;
  @IsOptional() @IsIn(STATUSES) status?: string;
}
class ListDto {
  @IsOptional() @IsIn(STATUSES) status?: string;
  @IsOptional() @IsISO8601() from?: string;
  @IsOptional() @IsISO8601() to?: string;
  @IsOptional() @IsISO8601() before?: string;
  @Text(100) q?: string;
}
const check = (expectedType: new () => object) => new ValidationPipe({ expectedType, transform: true, whitelist: true });

@Controller('leads')
export class LeadsController {
  constructor(@Inject(Db) private readonly db: Db) {}

  private async insert(d: PanelLeadDto, source: string) {
    const keys = FIELDS.filter((f) => d[f as Field]);
    const cols = ['source', 'status', ...keys];
    const [row] = await this.db.rows<{ id: string }>(
      `insert into leads (${cols.join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')}) returning *`,
      [source, d.status ?? 'new', ...keys.map((k) => d[k as Field])],
    );
    return row;
  }

  /** Public: the quote form on the website. */
  @Post()
  async fromWebsite(@Body(check(WebsiteLeadDto)) body: WebsiteLeadDto) {
    if (body.website) return { ok: true };
    if (!body.name || !(body.phone || body.email)) throw new BadRequestException('Please give your name and a phone number or email.');
    const [{ n }] = await this.db.rows<{ n: number }>(`select count(*)::int as n from leads where source <> 'panel' and created_at > now() - interval '1 minute'`);
    if (n >= 30) throw new HttpException('Too many enquiries at once. Please try again in a minute.', 429);
    await this.insert(body, body.source ?? 'website');
    return { ok: true };
  }

  @Post('manual')
  @UseGuards(SessionGuard)
  fromPanel(@Body(check(PanelLeadDto)) body: PanelLeadDto) {
    if (!body.name) throw new BadRequestException('Please give the client a name.');
    return this.insert(body, 'panel');
  }

  @Get()
  @UseGuards(SessionGuard)
  async list(@Query(check(ListDto)) query: ListDto) {
    const values: unknown[] = [];
    const where: string[] = [];
    const add = (sql: (p: string) => string, v: unknown) => { values.push(v); where.push(sql(`$${values.length}`)); };
    if (query.from) add((p) => `created_at >= ${p}`, query.from);
    if (query.to) add((p) => `created_at < ${p}`, query.to);
    if (query.q) {
      const like = `%${query.q.replace(/[\\%_]/g, '\\$&')}%`;
      add((p) => `concat_ws(' ', name, country, phone, email, piston, engine, message, notes) ilike ${p}`, like);
    }
    const sql = () => (where.length ? `where ${where.join(' and ')}` : '');
    // Tab numbers follow the day and search filters, but not the chosen tab.
    const counts = await this.db.rows<{ status: string; n: number }>(`select status, count(*)::int as n from leads ${sql()} group by status`, [...values]);
    const [{ n: waiting }] = await this.db.rows<{ n: number }>(`select count(*)::int as n from leads where status = 'new'`);
    if (query.status) add((p) => `status = ${p}`, query.status);
    if (query.before) add((p) => `created_at < ${p}`, query.before);
    const found = await this.db.rows(`select * from leads ${sql()} order by created_at desc limit ${PAGE + 1}`, values);
    return { leads: found.slice(0, PAGE), more: found.length > PAGE, waiting, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) };
  }

  @Patch(':id')
  @UseGuards(SessionGuard)
  async edit(@Param('id', ParseUUIDPipe) id: string, @Body(check(PanelLeadDto)) body: PanelLeadDto) {
    if (body.name === '') throw new BadRequestException('Please give the client a name.');
    const keys = [...FIELDS, 'status' as const].filter((k) => body[k] !== undefined && body[k] !== null);
    if (!keys.length) throw new BadRequestException('Nothing to change.');
    const [row] = await this.db.rows(
      `update leads set ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')}, updated_at = now() where id = $1 returning *`,
      [id, ...keys.map((k) => body[k])],
    );
    if (!row) throw new NotFoundException('This client was already deleted.');
    return row;
  }

  @Delete(':id')
  @UseGuards(SessionGuard)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.db.rows('delete from leads where id = $1', [id]);
    return { ok: true };
  }
}
