from abc import ABC, abstractmethod
from datetime import date

from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.report_schema import ProductSalesResponse, SalesSummaryResponse


class ReportRepositoryInterface(ABC):
    @abstractmethod
    async def get_sales_summary(
        self,
        db: AsyncSession,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> SalesSummaryResponse:
        pass

    @abstractmethod
    async def get_product_sales(
        self,
        db: AsyncSession,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> list[ProductSalesResponse]:
        pass