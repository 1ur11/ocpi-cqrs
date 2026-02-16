import {
  Controller,
  Post,
  Patch,
  Get,
  Param,
  Body,
  Logger,
  HttpCode,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { StartSessionCommand } from '../commands/start-session.command.js';
import { UpdateSessionCommand } from '../commands/update-session.command.js';
import { CompleteSessionCommand } from '../commands/complete-session.command.js';
import { GetSessionQuery } from '../queries/get-session.query.js';
import { GetAllSessionsQuery } from '../queries/get-all-sessions.query.js';
import { StartSessionDto, UpdateSessionDto } from '../dto/index.js';
import {
  OcpiResponse,
  ocpiSuccess,
  ocpiError,
} from '../../common/ocpi-response.js';
import { OcpiStatusCode } from '../../common/ocpi-status-codes.js';
import { SessionReadModel } from '../read-models/session.read-model.js';

/**
 * CPO Sessions Controller — the HTTP layer for Postman.
 *
 * This is the entry point for all session operations.
 * The controller is intentionally thin — it only:
 * 1. Receives HTTP requests
 * 2. Dispatches commands/queries to the appropriate Bus
 * 3. Returns OCPI-formatted responses
 *
 * All business logic lives in:
 * - Command handlers (write side)
 * - Aggregate (domain rules)
 * - Query handlers (read side)
 *
 * Endpoints:
 *   POST   /cpo/sessions/start          → start a new session
 *   PATCH  /cpo/sessions/:id/update     → update meter values
 *   POST   /cpo/sessions/:id/complete   → complete the session
 *   GET    /cpo/sessions                → list all sessions
 *   GET    /cpo/sessions/:id            → get single session
 */
@Controller('cpo/sessions')
export class CpoSessionsController {
  private readonly logger = new Logger(CpoSessionsController.name);

  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  // ─── WRITE ENDPOINTS (Commands) ───────────────────────────

  /**
   * POST /cpo/sessions/start
   *
   * Simulate eMSP requesting the CPO to start a charging session.
   *
   * Postman body (Amsterdam AC 22kW charger):
   * {
   *   "country_code": "NL",
   *   "party_id": "GCN",
   *   "location_id": "AMS-001",
   *   "evse_uid": "AMS-001-E1",
   *   "connector_id": "C1",
   *   "token_uid": "TOKEN-001",
   *   "auth_method": "WHITELIST"
   * }
   *
   * Currency is auto-resolved from the location's tariff.
   */
  @Post('start')
  async startSession(
    @Body() dto: StartSessionDto,
  ): Promise<OcpiResponse<{ session_id: string }>> {
    this.logger.log(
      `POST /cpo/sessions/start → ${dto.location_id}/${dto.evse_uid}`,
    );

    try {
      const sessionId = await this.commandBus.execute(
        new StartSessionCommand(
          dto.country_code,
          dto.party_id,
          dto.location_id,
          dto.evse_uid,
          dto.connector_id,
          dto.token_uid,
          dto.auth_method,
          dto.currency ?? 'EUR',
        ),
      );

      return ocpiSuccess(
        { session_id: sessionId },
        'Session started successfully',
      );
    } catch (error) {
      throw new BadRequestException(
        ocpiError(
          OcpiStatusCode.CLIENT_ERROR,
          error instanceof Error ? error.message : 'Failed to start session',
        ),
      );
    }
  }

  /**
   * PATCH /cpo/sessions/:id/update
   *
   * Simulate new meter values arriving from the charge point.
   *
   * Postman body:
   * {
   *   "kwh": 15.5,
   *   "total_cost": 7.75
   * }
   */
  @Patch(':id/update')
  async updateSession(
    @Param('id') sessionId: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<OcpiResponse<{ session_id: string }>> {
    this.logger.log(`PATCH /cpo/sessions/${sessionId}/update → ${dto.kwh} kWh`);

    try {
      await this.commandBus.execute(
        new UpdateSessionCommand(sessionId, dto.kwh, dto.total_cost),
      );

      return ocpiSuccess(
        { session_id: sessionId },
        'Session updated successfully',
      );
    } catch (error) {
      throw new BadRequestException(
        ocpiError(
          OcpiStatusCode.CLIENT_ERROR,
          error instanceof Error ? error.message : 'Failed to update session',
        ),
      );
    }
  }

  /**
   * POST /cpo/sessions/:id/complete
   *
   * Complete a charging session. No body needed.
   * Triggers the saga → CDR creation automatically.
   */
  @Post(':id/complete')
  @HttpCode(200)
  async completeSession(
    @Param('id') sessionId: string,
  ): Promise<OcpiResponse<{ session_id: string }>> {
    this.logger.log(`POST /cpo/sessions/${sessionId}/complete`);

    try {
      await this.commandBus.execute(new CompleteSessionCommand(sessionId));

      return ocpiSuccess(
        { session_id: sessionId },
        'Session completed successfully. CDR creation triggered.',
      );
    } catch (error) {
      throw new BadRequestException(
        ocpiError(
          OcpiStatusCode.CLIENT_ERROR,
          error instanceof Error ? error.message : 'Failed to complete session',
        ),
      );
    }
  }

  // ─── READ ENDPOINTS (Queries) ─────────────────────────────

  /**
   * GET /cpo/sessions
   *
   * List all sessions from the read model (projection).
   */
  @Get()
  async getAllSessions(): Promise<OcpiResponse<SessionReadModel[]>> {
    this.logger.log('GET /cpo/sessions');

    const sessions = await this.queryBus.execute(new GetAllSessionsQuery());
    return ocpiSuccess(sessions);
  }

  /**
   * GET /cpo/sessions/:id
   *
   * Get a single session by ID from the read model.
   */
  @Get(':id')
  async getSession(
    @Param('id') sessionId: string,
  ): Promise<OcpiResponse<SessionReadModel>> {
    this.logger.log(`GET /cpo/sessions/${sessionId}`);

    const session = await this.queryBus.execute(new GetSessionQuery(sessionId));

    if (!session) {
      throw new NotFoundException(
        ocpiError(
          OcpiStatusCode.UNKNOWN_LOCATION,
          `Session ${sessionId} not found`,
        ),
      );
    }

    return ocpiSuccess(session);
  }
}
