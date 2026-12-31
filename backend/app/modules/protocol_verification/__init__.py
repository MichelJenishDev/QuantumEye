"""Protocol Verification Engine module.

Boundary: Verifies protocol invariants and integrity checks on execution transcripts.
"""

from app.modules.protocol_verification.interfaces import (
    MODULE_DESCRIPTOR,
    ProtocolVerifierPort,
)
from app.modules.protocol_verification.service import ProtocolVerificationService

__all__ = ["MODULE_DESCRIPTOR", "ProtocolVerificationService", "ProtocolVerifierPort"]
