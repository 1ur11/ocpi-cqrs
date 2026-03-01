import { Controller, Get, Inject, Logger } from '@nestjs/common';
import { ITariffRepository } from '@app/domain';
import { ocpiSuccess } from '@app/common';

/**
 * Tariffs Controller — browse available tariffs.
 *
 * Use this endpoint to discover tariff_id values
 * for the start session request.
 */
@Controller('cpo')
export class TariffsController {
  private readonly logger = new Logger(TariffsController.name);

  constructor(
    @Inject(ITariffRepository)
    private readonly tariffRepo: ITariffRepository,
  ) {}

  /**
   * GET /cpo/tariffs
   * List all available tariffs with elements and price components.
   */
  @Get('tariffs')
  async getTariffs() {
    this.logger.log('GET /cpo/tariffs');
    const tariffs = await this.tariffRepo.getAllTariffs();
    return ocpiSuccess(tariffs);
  }
}
