import { Request, Response } from 'express';
import tradingViewService from '../services/tradingview.service';
import logger from '../config/logger';
import { UdfConfiguration, SymbolInfo } from '../types/tradingview';

// Common resolutions supported by our service
const SUPPORTED_RESOLUTIONS = ['1', '5', '15', '30', '60', '240', 'D', 'W', 'M'];
const INTRADAY_MULTIPLIERS = ['1', '5', '15', '30', '60', '240'];

class TradingViewController {
  // UDF Config endpoint
  public async getConfig(req: Request, res: Response) {
    try {
      const config: UdfConfiguration = {
        supported_resolutions: SUPPORTED_RESOLUTIONS,
        supports_marks: false,
        supports_time: true,
        supports_timescale_marks: false,
        has_intraday: true,
        intraday_multipliers: INTRADAY_MULTIPLIERS,
        has_daily: true,
        has_weekly_and_monthly: true,
        exchanges: [
          {
            value: 'ALPACA',
            name: 'Alpaca Network',
            desc: 'Alpaca Network DEX'
          }
        ],
        symbols_types: [
          {
            value: 'crypto',
            name: 'Cryptocurrency'
          }
        ]
      };

      res.json(config);
    } catch (error: any) {
      logger.error('Error in getConfig:', {
        error: {
          message: error.message,
          stack: error.stack
        }
      });
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // UDF Symbol Info endpoint
  public async getSymbolInfo(req: Request, res: Response) {
    try {
      const symbol = req.query.symbol as string;
      if (!symbol) {
        return res.status(400).json({ error: 'Symbol is required' });
      }

      logger.info('Symbol info requested:', { symbol });

      const symbolInfo: SymbolInfo = {
        symbol: symbol,
        ticker: symbol,
        name: 'PACA Token',
        description: 'Alpaca Network Token',
        type: 'crypto',
        session: '24x7',
        exchange: 'ALPACA',
        listed_exchange: 'ALPACA',
        timezone: 'Etc/UTC',
        minmov: 1,
        pricescale: 100000000, // 8 decimals
        has_intraday: true,
        has_daily: true,
        has_weekly_and_monthly: true,
        supported_resolutions: SUPPORTED_RESOLUTIONS,
        currency_code: 'USD',
        original_currency_code: 'USD',
        data_status: 'streaming',
        intraday_multipliers: INTRADAY_MULTIPLIERS,
        has_empty_bars: true,
        volume_precision: 2
      };

      logger.info('Returning symbol info:', symbolInfo);
      res.json(symbolInfo);
    } catch (error: any) {
      logger.error('Error in getSymbolInfo:', {
        error: {
          message: error.message,
          stack: error.stack
        },
        context: { symbol: req.query.symbol }
      });
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // UDF History endpoint
  public async getHistory(req: Request, res: Response) {
    try {
      const { from, to, resolution } = req.query;
      
      if (!from || !to || !resolution) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      try {
        const history = await tradingViewService.getHistory(
          parseInt(from as string),
          parseInt(to as string),
          resolution as string
        );

        res.json(history);
      } catch (error: any) {
        logger.error('Error getting history:', {
          error: {
            message: error.message,
            stack: error.stack
          },
          context: {
            from: req.query.from,
            to: req.query.to,
            resolution: req.query.resolution
          }
        });
        res.status(500).json({ error: error.message || 'Internal server error' });
      }
    } catch (error: any) {
      logger.error('Error in getHistory:', {
        error: {
          message: error.message,
          stack: error.stack
        },
        context: {
          from: req.query.from,
          to: req.query.to,
          resolution: req.query.resolution
        }
      });
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  // UDF Search endpoint
  public async search(req: Request, res: Response) {
    try {
      const query = req.query.query as string;
      if (!query) {
        return res.status(400).json({ error: 'Query is required' });
      }

      // Only return results if the query matches our token
      const results = query.toLowerCase().includes('paca') ? [{
        symbol: 'PACA',
        full_name: 'ALPACA:PACA',
        description: 'Alpaca Network Token',
        exchange: 'ALPACA',
        ticker: 'PACA',
        type: 'crypto'
      }] : [];

      res.json(results);
    } catch (error: any) {
      logger.error('Error in search:', {
        error: {
          message: error.message,
          stack: error.stack
        },
        context: { query: req.query.query }
      });
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

export default new TradingViewController(); 