// Additional bilingual multiple-choice variants built from the original v2.0
// review cards. Each row references a flashcard and supplies two distractors.
// The correct answer and explanation come from that card.
// topic, zero-based card index, English distractors, Bangla distractors.
const MOCK_VARIANT_ROWS = [
  ['v2-cables',1,'Optical time-domain reflectometry (OTDR)','A DNS lookup','OTDR দিয়ে fiber পরীক্ষা','DNS lookup'],
  ['v2-cables',2,'10 meters','1 kilometer','১০ মিটার','১ কিলোমিটার'],
  ['v2-cables',3,'The VLAN identifier','The configured duplex mode','VLAN identifier','Configured duplex mode'],
  ['v2-cables',5,'When PortFast is enabled','When a DHCP relay is configured','PortFast চালু থাকলে','DHCP relay থাকলে'],
  ['v2-cables',10,'show ip route','show vlan brief','show ip route','show vlan brief'],
  ['v2-client',0,'The DNS record type only','The OSPF area number','শুধু DNS record type','OSPF area number'],
  ['v2-client',3,'A neighbor solicitation','A DHCP Discover','Neighbor solicitation','DHCP Discover'],
  ['v2-client',4,'A multicast group address','A loopback address','Multicast group address','Loopback address'],
  ['v2-client',6,'nslookup','route print','nslookup','route print'],
  ['v2-client',8,'The OSPF area','The NAT pool','OSPF area','NAT pool'],
  ['v2-dhcp',0,'Offer, Discover, Acknowledge, Request','Discover, Request, Offer, Acknowledge','Offer, Discover, Acknowledge, Request','Discover, Request, Offer, Acknowledge'],
  ['v2-dhcp',5,'show ip dhcp binding','show ip route','show ip dhcp binding','show ip route'],
  ['v2-dhcp',2,'Only on the DHCP server interface','On any unrelated trunk port','শুধু DHCP server-এর interface-এ','যেকোনো অন্য trunk port-এ'],
  ['v2-operations',7,'Only the local DNS cache','Only the switch hostname','শুধু local DNS cache','শুধু switch-এর hostname'],
  ['v2-operations',1,'CDP','VTP','CDP','VTP'],
  ['v2-operations',2,'show spanning-tree','show ip route','show spanning-tree','show ip route'],
  ['v2-operations',5,'To elect an STP root','To change a DNS record','STP root বাছতে','DNS record বদলাতে'],
  ['v2-operations',6,'A host MAC address','A DHCP lease duration','Host-এর MAC address','DHCP lease-এর সময়'],
  ['v2-operations',8,'The interface is administratively disabled','The physical cable is definitely unplugged','Interface configuration দিয়ে বন্ধ','Cable নিশ্চিতভাবে খুলে গেছে'],
  ['v2-rstp',0,'A DHCP address pool','An OSPF process','DHCP address pool','OSPF process'],
  ['v2-rstp',1,'The highest bridge ID wins','The highest IP address wins','সর্বোচ্চ bridge ID জেতে','সর্বোচ্চ IP address জেতে'],
  ['v2-rstp',2,'The port with the most VLANs','A port toward an end host','সবচেয়ে বেশি VLAN-এর port','End host-এর দিকে port'],
  ['v2-rstp',3,'The primary forwarding path','A permanently shut interface','প্রধান forwarding path','স্থায়ীভাবে বন্ধ interface'],
  ['v2-rstp',4,'Elects the root bridge','Encrypts frames on the port','Root bridge নির্বাচন করে','Port-এর frame encrypt করে'],
  ['v2-rstp',7,'It forces the port into forwarding','It changes the root bridge priority','Port-কে জোর করে forwarding-এ নেয়','Root bridge priority বদলায়'],
  ['v2-rstp',10,'spanning-tree mode pvst','spanning-tree portfast default','spanning-tree mode pvst','spanning-tree portfast default'],
  ['v2-ospf3',7,'IPv6 neighbor advertisements','DHCPv6 Request messages','IPv6 neighbor advertisement','DHCPv6 Request message'],
  ['v2-ospf3',1,'Area 1','Area 100','Area 1','Area 100'],
  ['v2-ospf3',2,'Only global unicast addresses','IPv4 broadcast addresses','শুধু global unicast address','IPv4 broadcast address'],
  ['v2-ospf3',3,'Yes; it is a 128-bit IPv6 address','No; it is a 48-bit MAC address','হ্যাঁ; ১২৮-বিট IPv6 address','না; ৪৮-বিট MAC address'],
  ['v2-ospf3',5,'show ipv6 route','show ip ospf neighbor','show ipv6 route','show ip ospf neighbor'],
  ['v2-fhrp',0,'The physical address of one router','A DNS alias for the router','এক router-এর physical address','Router-এর DNS alias'],
  ['v2-fhrp',1,'Master and backup','Root and designated','Master ও backup','Root ও designated'],
  ['v2-fhrp',9,'Raise it when the upstream link fails','Change the virtual gateway address','Upstream link ব্যর্থ হলে priority বাড়ায়','Virtual gateway address বদলায়'],
  ['v2-fhrp',4,'1','255','১','২৫৫'],
  ['v2-fhrp',5,'Prevent the router from taking over','Change the virtual IP address','Router-এর takeover ঠেকায়','Virtual IP address বদলায়'],
  ['v2-aaa',0,'Address, ARP, and ACL','Access, alarm, and audit','Address, ARP ও ACL','Access, alarm ও audit'],
  ['v2-aaa',4,'UDP port 1812','TCP port 22','UDP port 1812','TCP port 22'],
  ['v2-aaa',5,'TCP 49 and TCP 50','UDP 53 and UDP 54','TCP 49 ও TCP 50','UDP 53 ও UDP 54'],
  ['v2-transfer',0,'Telnet','Plain HTTP','Telnet','সাধারণ HTTP'],
  ['v2-transfer',1,'TCP 21','UDP 69','TCP 21','UDP 69'],
  ['v2-dns',0,'AAAA','PTR','AAAA','PTR'],
  ['v2-dns',1,'A','CNAME','A','CNAME'],
  ['v2-dns',2,'MX','NS','MX','NS'],
  ['v2-layer2',0,'Elect the STP root','Encrypt every Ethernet frame','STP root নির্বাচন','সব Ethernet frame encrypt'],
  ['v2-layer2',6,'Untrusted ports','STP root ports','Untrusted port','STP root port'],
  ['v2-ai',0,'It always runs a fixed script without choices','It only adds VLAN tags','সিদ্ধান্ত ছাড়া fixed script চালায়','শুধু VLAN tag যোগ করে'],
  ['v2-ai',4,'Managing only through a provider cloud','Managing only through a central controller','শুধু provider cloud দিয়ে পরিচালনা','শুধু central controller দিয়ে পরিচালনা'],
  ['v2-ai',7,'A physical link from controller to switch','Power delivery to a switch','Controller থেকে switch-এ physical link','Switch-এ বিদ্যুৎ সরবরাহ'],
  ['v2-ansible',6,'A repeated multi-step deployment','Configuring DNS records','বারবার বহু ধাপের deployment','DNS record configure করা'],
  ['v2-ansible',1,'XML','CSV','XML','CSV'],
  ['v2-ansible',4,'cisco.ios.ios_config','ansible.builtin.copy','cisco.ios.ios_config','ansible.builtin.copy']
];
const MOCK_VARIANTS=MOCK_VARIANT_ROWS.map(([topic,index,enWrong1,enWrong2,bnWrong1,bnWrong2])=>{
  const card=V2_FLASHCARDS.find(q=>q.topic===topic&&q.id.endsWith(`-${index+1}`));
  if(!card)throw new Error(`Missing v2.0 flashcard ${topic} #${index+1}`);
  return {id:`mv-${topic.slice(3)}-${index+1}`,topic,domain:MOCK_DOMAIN_BY_TOPIC[topic],answer:0,
    en:[card.q,[card.a,enWrong1,enWrong2],card.a],bn:[card.bnQ,[card.bnA,bnWrong1,bnWrong2],card.bnA]};
});
const MOCK_BANK=[...MOCK_QUESTIONS,...MOCK_VARIANTS,...MOCK_SCENARIOS];
