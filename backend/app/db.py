from collections.abc import AsyncGenerator
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from app.config import get_settings
from app.models import Base, Match, User

settings = get_settings()

engine = create_async_engine(
    settings.async_database_url,
    pool_size=20,
    max_overflow=30,
    pool_pre_ping=True,
    connect_args=settings.db_connect_args,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session


async def init_db() -> None:
    """Ensure schema exists and seed default demo match & test accounts."""
    from app.auth import hash_password

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        demo = await session.get(Match, "demo")
        if not demo:
            session.add(
                Match(
                    id="demo",
                    title="India vs Australia — Live T20 Match Centre",
                    team_a="IND",
                    team_b="AUS",
                    overs_per_innings=5,
                    status="live",
                    current_innings=1,
                    loop_count=0,
                )
            )

        for email, password, name, role in [
            (settings.ADMIN_EMAIL, settings.ADMIN_PASSWORD, "Match Admin", "admin"),
            (settings.FAN_EMAIL, settings.FAN_PASSWORD, "Demo Fan", "fan"),
        ]:
            res = await session.execute(select(User).where(User.email == email))
            if not res.scalar_one_or_none():
                session.add(
                    User(
                        email=email,
                        password_hash=hash_password(password),
                        name=name,
                        role=role,
                    )
                )

        await session.commit()
