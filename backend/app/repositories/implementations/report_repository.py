from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import Product
from app.repositories.interfaces.report_repository import ReportRepositoryInterface
from app.schemas.report_schema import ProductSalesResponse, SalesSummaryResponse


class ReportRepository(ReportRepositoryInterface):

    async def get_sales_summary(
        self,
        db: AsyncSession,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> SalesSummaryResponse:

        date_filters = []

        if start_date:
            date_filters.append(Order.order_date >= start_date)

        if end_date:
            date_filters.append(
                Order.order_date < end_date + timedelta(days=1)
            )

        total_orders = await db.scalar(
            select(func.count(Order.order_id)).where(*date_filters)
        )

        paid_orders = await db.scalar(
            select(func.count(Order.order_id)).where(
                Order.order_status == "paid",
                *date_filters
            )
        )
        shipped_orders = await db.scalar(
            select(func.count(Order.order_id)).where(
                Order.order_status == "shipped",
                *date_filters
            )
        )

        delivered_orders = await db.scalar(
            select(func.count(Order.order_id)).where(
                Order.order_status == "delivered",
                *date_filters
            )
        )

        total_revenue = await db.scalar(
            select(func.sum(Order.total_amount)).where(
                Order.order_status == "paid",
                *date_filters
            )
        )

        pending_orders = await db.scalar(
            select(func.count(Order.order_id)).where(
                Order.order_status == "pending",
                *date_filters
            )
        )

        return SalesSummaryResponse(
            total_orders=total_orders or 0,
            paid_orders=paid_orders or 0,
            total_revenue=total_revenue or Decimal("0.00"),
            pending_orders=pending_orders or 0,
            shipped_orders=shipped_orders or 0,
            delivered_orders=delivered_orders or 0
        )

    async def get_product_sales(
        self,
        db: AsyncSession,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> list[ProductSalesResponse]:

        date_filters = []

        if start_date:
            date_filters.append(Order.order_date >= start_date)

        if end_date:
            date_filters.append(
                Order.order_date < end_date + timedelta(days=1)
            )

        result = await db.execute(
            select(
                Product.product_id,
                Product.product_name,
                func.sum(OrderItem.quantity).label("quantity_sold"),
                func.sum(OrderItem.subtotal).label("total_sales"),
            )
            .join(OrderItem, OrderItem.product_id == Product.product_id)
            .join(Order, Order.order_id == OrderItem.order_id)
            .where(
                Order.order_status.in_(("paid", "shipped", "delivered")),
                *date_filters
            )
            .group_by(Product.product_id, Product.product_name)
            .order_by(func.sum(OrderItem.quantity).desc())
        )

        rows = result.all()

        return [
            ProductSalesResponse(
                product_id=row.product_id,
                product_name=row.product_name,
                quantity_sold=row.quantity_sold,
                total_sales=row.total_sales or Decimal("0.00"),
            )
            for row in rows
        ]