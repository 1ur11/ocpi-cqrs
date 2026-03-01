import { Controller, Get, Inject, Logger } from '@nestjs/common';
import { ILocationRepository } from '@app/domain';
import { ocpiSuccess } from '@app/common';

/**
 * Locations Controller — browse available charging locations.
 *
 * Use these endpoints to discover valid location_id, evse_uid,
 * and connector_id values for the start session request.
 */
@Controller('cpo')
export class LocationsController {
  private readonly logger = new Logger(LocationsController.name);

  constructor(
    @Inject(ILocationRepository)
    private readonly locationRepo: ILocationRepository,
  ) {}

  /**
   * GET /cpo/locations
   * List all CPO locations with EVSEs and connectors.
   */
  @Get('locations')
  async getLocations() {
    this.logger.log('GET /cpo/locations');
    const locations = await this.locationRepo.getAllLocations();
    return ocpiSuccess(locations);
  }
}
