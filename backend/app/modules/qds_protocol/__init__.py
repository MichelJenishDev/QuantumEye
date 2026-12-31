"""QDS Protocol Engine module.

Boundary: Protocol execution orchestration strictly driven by a user-supplied QDS
specification. No QDS scheme is assumed or invented at this stage.
"""

from app.modules.qds_protocol.interfaces import MODULE_DESCRIPTOR, QdsProtocolPort
from app.modules.qds_protocol.service import QdsProtocolService

__all__ = ["MODULE_DESCRIPTOR", "QdsProtocolPort", "QdsProtocolService"]
