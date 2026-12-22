-- The development server uses the production role plus these local-only rights.
grant select,insert,update on local_accounts to cwl_backend;
grant update(payment_status,status) on orders to cwl_backend;
grant insert on payments to cwl_backend;
create policy simulated on payments for insert to cwl_backend with check(provider='local');
