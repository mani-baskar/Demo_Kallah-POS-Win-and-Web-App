import { ActorRole } from '../../types/customers';
import { SUPPLIER_WEEKLY_TREND } from '../../data/mockSuppliers';
import { useSuppliersModule } from '../../hooks/useSuppliersModule';
import { SupplierOverviewView } from './SupplierOverviewView';
import { SupplierDirectoryCatalogView } from './SupplierDirectoryCatalogView';
import { SupplierSourcingOrdersView } from './SupplierSourcingOrdersView';
import { SupplierPayablesPerformanceView } from './SupplierPayablesPerformanceView';
import {
  CatalogOfferModal,
  ConnectionRequestModal,
  DecideShipmentModal,
  DeliveryCommitmentModal,
  DispatchRefModal,
  InboundProposalModal,
  PrepareRfqModal,
  QualityScoreModal,
  RecordAckModal,
  RelationshipTermsModal,
  RequestPoConfirmModal,
  ReviewInboundModal,
  SelectOfferModal,
  ShipmentProposalModal,
  SupplierFormModal,
} from './SupplierModals';

interface SuppliersModuleHostProps {
  sup: ReturnType<typeof useSuppliersModule>;
  role: ActorRole;
  isDark: boolean;
}

export function SuppliersModuleHost({ sup, role, isDark }: SuppliersModuleHostProps) {
  const { state, activeTab, modals, handlers } = sup;

  return (
    <>
      {activeTab === 'overview' && (
        <SupplierOverviewView
          suppliers={state.suppliers}
          products={state.products}
          offers={state.offers}
          inboundProposals={state.inboundProposals}
          coordinations={state.coordinations}
          payables={state.payables}
          qualityScores={state.qualityScores}
          shipmentProposals={state.shipmentProposals}
          weeklyTrend={SUPPLIER_WEEKLY_TREND}
          role={role}
          isDark={isDark}
          onNavigate={sup.navigate}
          onInspectSupplier={sup.inspectSupplier}
          onOpenAddSupplier={() =>
            modals.setSupplierFormModal({ open: true, existing: null })
          }
          onOpenAddOffer={() => modals.setOfferModal({ open: true })}
          onOpenPrepareRfq={() => modals.setRfqOpen(true)}
          onOpenRequestPo={() => modals.setRequestPoModal({ open: true })}
          onOpenRateQuality={() => modals.setQualityModal({ open: true })}
          onReviewInbound={(proposal, approve) =>
            modals.setReviewInboundModal({ proposal, approve })
          }
          onDecideShipment={(proposal, accept) =>
            modals.setDecideShipmentModal({ proposal, accept })
          }
        />
      )}

      {activeTab === 'directory_catalog' && (
        <SupplierDirectoryCatalogView
          section={sup.directorySection}
          onChangeSection={sup.setDirectorySection}
          suppliers={state.suppliers}
          termsByParty={state.termsByParty}
          products={state.products}
          offers={state.offers}
          inboundProposals={state.inboundProposals}
          payables={state.payables}
          qualityScores={state.qualityScores}
          connections={state.connections}
          selectedSupplierUid={sup.selectedSupplierUid}
          role={role}
          onSelectSupplier={sup.setSelectedSupplierUid}
          onOpenAddSupplier={() =>
            modals.setSupplierFormModal({ open: true, existing: null })
          }
          onOpenEditSupplier={(existing) =>
            modals.setSupplierFormModal({ open: true, existing })
          }
          onToggleBranchEligibility={handlers.handleToggleBranchEligibility}
          onOpenEditTerms={(s) => modals.setTermsSupplier(s)}
          onOpenAddOffer={(supplierUid) =>
            modals.setOfferModal({ open: true, supplierUid })
          }
          onOpenInboundProposal={(supplierUid) =>
            modals.setInboundModal({ open: true, supplierUid })
          }
          onReviewInbound={(proposal, approve) =>
            modals.setReviewInboundModal({ proposal, approve })
          }
          onOpenRequestPo={(supplierUid) =>
            modals.setRequestPoModal({ open: true, supplierUid })
          }
          onOpenRateQuality={(supplierUid) =>
            modals.setQualityModal({ open: true, supplierUid })
          }
          onOpenConnectB2B={(supplierUid) =>
            modals.setConnectModal({ open: true, supplierUid })
          }
        />
      )}

      {activeTab === 'sourcing_orders' && (
        <SupplierSourcingOrdersView
          section={sup.sourcingSection}
          onChangeSection={sup.setSourcingSection}
          suppliers={state.suppliers}
          products={state.products}
          offers={state.offers}
          rfqs={state.rfqs}
          selectedOffers={state.selectedOffers}
          coordinations={state.coordinations}
          onInspectSupplier={sup.inspectSupplier}
          onOpenPrepareRfq={() => modals.setRfqOpen(true)}
          onOpenAddOffer={() => modals.setOfferModal({ open: true })}
          onOpenSelectOffer={(offer) => modals.setSelectingOffer(offer)}
          onOpenRequestPo={() => modals.setRequestPoModal({ open: true })}
          onOpenRecordAck={(c) => modals.setAckCoord(c)}
          onOpenDeliveryCommit={(c) => modals.setCommitCoord(c)}
          onOpenDispatchRef={(c) => modals.setDispatchCoord(c)}
        />
      )}

      {activeTab === 'payables_performance' && (
        <SupplierPayablesPerformanceView
          section={sup.payablesSection}
          onChangeSection={sup.setPayablesSection}
          suppliers={state.suppliers}
          payables={state.payables}
          qualityScores={state.qualityScores}
          connections={state.connections}
          shipmentProposals={state.shipmentProposals}
          role={role}
          onInspectSupplier={sup.inspectSupplier}
          onCopyPaymentAdvice={handlers.handleCopyPaymentAdvice}
          onOpenRateQuality={(supplierUid) =>
            modals.setQualityModal({ open: true, supplierUid })
          }
          onOpenConnectB2B={(supplierUid) =>
            modals.setConnectModal({ open: true, supplierUid })
          }
          onOpenShipmentProposal={(supplierUid) =>
            modals.setShipmentModal({ open: true, supplierUid })
          }
          onDecideShipment={(proposal, accept) =>
            modals.setDecideShipmentModal({ proposal, accept })
          }
        />
      )}

      {/* All 15 Working Supplier Modals */}
      <SupplierFormModal
        open={modals.supplierFormModal.open}
        existing={modals.supplierFormModal.existing}
        onClose={() => modals.setSupplierFormModal({ open: false, existing: null })}
        onSave={handlers.handleSaveSupplier}
      />
      <RelationshipTermsModal
        open={Boolean(modals.termsSupplier)}
        supplier={modals.termsSupplier}
        existing={
          modals.termsSupplier
            ? state.termsByParty[modals.termsSupplier.partyUid]
            : undefined
        }
        onClose={() => modals.setTermsSupplier(null)}
        onSave={handlers.handleSaveTerms}
      />
      <CatalogOfferModal
        open={modals.offerModal.open}
        suppliers={state.suppliers}
        products={state.products}
        defaultSupplierUid={modals.offerModal.supplierUid}
        onClose={() => modals.setOfferModal({ open: false })}
        onSave={handlers.handleSaveCatalogOffer}
      />
      <InboundProposalModal
        open={modals.inboundModal.open}
        suppliers={state.suppliers}
        products={state.products}
        defaultSupplierUid={modals.inboundModal.supplierUid}
        onClose={() => modals.setInboundModal({ open: false })}
        onSubmitProposal={handlers.handleSubmitInboundProposal}
      />
      <ReviewInboundModal
        proposal={modals.reviewInboundModal.proposal}
        approve={modals.reviewInboundModal.approve}
        onClose={() => modals.setReviewInboundModal({ proposal: null, approve: true })}
        onConfirm={handlers.handleConfirmReviewInbound}
      />
      <PrepareRfqModal
        open={modals.rfqOpen}
        products={state.products}
        onClose={() => modals.setRfqOpen(false)}
        onSave={handlers.handlePrepareRfq}
      />
      <SelectOfferModal
        offer={modals.selectingOffer}
        supplierName={
          modals.selectingOffer ? sup.supplierName(modals.selectingOffer.supplierUid) : ''
        }
        productName={
          modals.selectingOffer ? sup.productName(modals.selectingOffer.productUid) : ''
        }
        onClose={() => modals.setSelectingOffer(null)}
        onConfirm={handlers.handleConfirmSelectOffer}
      />
      <RequestPoConfirmModal
        open={modals.requestPoModal.open}
        suppliers={state.suppliers}
        defaultSupplierUid={modals.requestPoModal.supplierUid}
        onClose={() => modals.setRequestPoModal({ open: false })}
        onSave={handlers.handleRequestPoConfirm}
      />
      <RecordAckModal
        coord={modals.ackCoord}
        onClose={() => modals.setAckCoord(null)}
        onSave={handlers.handleRecordAck}
      />
      <DeliveryCommitmentModal
        coord={modals.commitCoord}
        onClose={() => modals.setCommitCoord(null)}
        onSave={handlers.handleRecordDeliveryCommit}
      />
      <DispatchRefModal
        coord={modals.dispatchCoord}
        onClose={() => modals.setDispatchCoord(null)}
        onSave={handlers.handleRecordDispatch}
      />
      <QualityScoreModal
        open={modals.qualityModal.open}
        suppliers={state.suppliers}
        defaultSupplierUid={modals.qualityModal.supplierUid}
        onClose={() => modals.setQualityModal({ open: false })}
        onSave={handlers.handleRecordQuality}
      />
      <ConnectionRequestModal
        open={modals.connectModal.open}
        suppliers={state.suppliers}
        defaultSupplierUid={modals.connectModal.supplierUid}
        onClose={() => modals.setConnectModal({ open: false })}
        onSave={handlers.handleSendConnection}
      />
      <ShipmentProposalModal
        open={modals.shipmentModal.open}
        suppliers={state.suppliers}
        defaultSupplierUid={modals.shipmentModal.supplierUid}
        onClose={() => modals.setShipmentModal({ open: false })}
        onSave={handlers.handleCreateShipmentProposal}
      />
      <DecideShipmentModal
        proposal={modals.decideShipmentModal.proposal}
        accept={modals.decideShipmentModal.accept}
        onClose={() => modals.setDecideShipmentModal({ proposal: null, accept: true })}
        onConfirm={handlers.handleDecideShipment}
      />
    </>
  );
}
