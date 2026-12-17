"""Public outcome metadata for display on either network."""

from pydantic import BaseModel

from app.models.market import PayoutKind


class OutcomeLabel(BaseModel):
    """No prices or trading eligibility are implied by a historical label."""

    id: str
    title: str
    sides: list[str]    # display names of side 0 and side 1
    payout: PayoutKind
