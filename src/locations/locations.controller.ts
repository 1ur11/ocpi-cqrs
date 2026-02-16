import { Controller, Get, Logger } from '@nestjs/common';
import { LocationService } from './location.service.js';
import { ocpiSuccess } from '../common/ocpi-response.js';

/**
 * Locations Controller — browse available charging locations & tariffs.
 *
 * Use these endpoints to discover valid location_id, evse_uid,
 * and connector_id values for the start session request.
 */
@Controller('cpo')
export class LocationsController {
  private readonly logger = new Logger(LocationsController.name);

  constructor(private readonly locationService: LocationService) {}

  /**
   * GET /cpo/locations
   * List all CPO locations with EVSEs and connectors.
   */
  @Get('locations')
  getLocations() {
    this.logger.log('GET /cpo/locations');
    return ocpiSuccess(this.locationService.getAllLocations());
  }

  /**
   * GET /cpo/tariffs
   * List all available tariffs.
   */
  @Get('tariffs')
  getTariffs() {
    this.logger.log('GET /cpo/tariffs');
    return ocpiSuccess(this.locationService.getAllTariffs());
  }
}
