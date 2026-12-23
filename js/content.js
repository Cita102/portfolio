/*
 * NỘI DUNG CỦA TRANG. Chỉ cần sửa file này khi muốn đổi chữ, số liệu hoặc pipeline.
 *
 * Cách viết chữ
 *   ['tiếng Việt', 'English']  chữ khác nhau giữa hai ngôn ngữ
 *   'MongoDB'                  chữ giống nhau ở cả hai ngôn ngữ
 *   Số tiếng Việt dùng dấu phẩy thập phân (41,4M), tiếng Anh dùng dấu chấm (41.4M).
 *   Nếu trong câu có dấu nháy đơn ' thì viết là \'
 *
 * Thêm một pipeline: chép nguyên một khối { id: ... } trong "pipelines", dán xuống dưới rồi đổi
 *   id        tên ngắn không dấu, không trùng pipeline khác
 *   category  'batch', 'stream' hoặc 'ai' (khớp với id trong "filters")
 *   selected  bước được chọn sẵn khi mở trang
 *   stages    các cột từ trái sang phải, mỗi cột là danh sách tên bước
 *   links     các đường nối, mỗi đường là [bước trước, bước sau]
 *   nodes     chi tiết từng bước
 *               layer: 'src' (nguồn), 'bronze' (thô), 'silver' (đã làm sạch), 'gold' (sẵn sàng dùng)
 *               icon:  db file queue fn pin web bucket star chart check filter stop
 *                      time vec text merge ask bot api
 *   metrics   ba con số nổi bật
 *   repo      tên repo trên GitHub; bỏ dòng này nếu mã nguồn không công khai
 *
 * Tiêu đề lớn, lời giới thiệu và thông tin liên hệ nằm trong index.html.
 */
window.PORTFOLIO = {
  github: 'https://github.com/Cita102',

  filters: [
    { id: 'all', name: ['Tất cả', 'All'] },
    { id: 'batch', name: ['Batch và warehouse', 'Batch and warehouse'] },
    { id: 'stream', name: ['Streaming', 'Streaming'] },
    { id: 'ai', name: ['Dữ liệu cho AI', 'Data for AI'] }
  ],

  pipelines: [
    {
      id: 'ecom', category: 'batch', selected: 'dbt',
      title: 'E-commerce Data Platform',
      kind: ['Dự án cá nhân, 2026', 'Personal project, 2026'],
      desc: [
        'Đưa toàn bộ hành vi người dùng của một website trang sức toàn cầu từ MongoDB lên BigQuery, làm giàu thêm vị trí và sản phẩm, rồi mô hình hóa thành star schema cho báo cáo.',
        'Moves every clickstream event of a global jewelry site from MongoDB to BigQuery, enriches it with location and product data, then models it as a star schema for reporting.'
      ],
      stages: [['mongo'], ['ip', 'exp', 'crawl'], ['gcs'], ['cf'], ['bq'], ['dbt'], ['bi']],
      links: [['mongo', 'ip'], ['mongo', 'exp'], ['mongo', 'crawl'], ['ip', 'gcs'], ['exp', 'gcs'], ['crawl', 'gcs'], ['gcs', 'cf'], ['cf', 'bq'], ['bq', 'dbt'], ['dbt', 'bi']],
      nodes: {
        mongo: {
          layer: 'src', icon: 'db', name: 'MongoDB', sub: ['41,4M sự kiện', '41.4M events'],
          text: [
            'Kho sự kiện gốc: 31 GB, 27 loại sự kiện, chạy trên một VM của Google Cloud chỉ mở cổng cho IP cá nhân.',
            'The original event store: 31 GB and 27 event types, on a Google Cloud VM whose port is open only to my own IP.'
          ]
        },
        ip: {
          layer: 'silver', icon: 'pin', name: 'IP2Location', sub: ['3,2M địa chỉ IP', '3.2M IP addresses'],
          text: [
            'Tra vị trí từ file có sẵn trên máy nên không tốn phí API. Ghi theo lô 10.000 bản ghi để không tràn RAM.',
            'Looks up locations in a local file, so there is no paid API. Writes in batches of 10,000 to keep memory flat.'
          ]
        },
        exp: {
          layer: 'bronze', icon: 'file', name: ['Xuất JSONL', 'JSONL export'], sub: ['83 file', '83 files'],
          text: [
            'Đọc bằng cursor, cắt mỗi phần 500.000 bản ghi, tải lên GCS rồi xóa file tạm. Không lúc nào phải nạp cả 41 triệu bản ghi vào RAM.',
            'Reads with a cursor, cuts parts of 500,000 records, uploads each to GCS and deletes the temp file. The 41M records never sit in memory together.'
          ]
        },
        crawl: {
          layer: 'silver', icon: 'web', name: 'Playwright', sub: ['18.925 sản phẩm', '18,925 products'],
          text: [
            'Crawler bất đồng bộ, 25 tác vụ song song, tự chạy tiếp khi bị ngắt. Lấy được 18.925 trên 19.417 sản phẩm từ hơn 20 trang quốc gia.',
            'An async crawler with 25 parallel tasks that resumes after interruptions. It collected 18,925 of 19,417 products from 20+ country sites.'
          ]
        },
        gcs: {
          layer: 'bronze', icon: 'bucket', name: 'Cloud Storage', sub: ['Data lake', 'Data lake'],
          text: [
            'Mỗi loại dữ liệu nằm ở một thư mục riêng: summary, ip_location, products. Đường dẫn chính là thứ quyết định bảng đích ở bước sau.',
            'Each data type has its own prefix: summary, ip_location, products. That path decides the target table in the next step.'
          ]
        },
        cf: {
          layer: 'bronze', icon: 'fn', name: 'Cloud Functions', sub: ['Tự nạp file mới', 'Loads new files'],
          text: [
            'Có file mới trên GCS là hàm tự chạy, chọn bảng theo đường dẫn và nạp vào BigQuery. Không cần ai bấm nút hay đặt lịch.',
            'A new file on GCS triggers the function, which picks the table from the path and loads it into BigQuery. No button, no schedule.'
          ]
        },
        bq: {
          layer: 'bronze', icon: 'db', name: 'BigQuery raw', sub: ['3 bảng thô', '3 raw tables'],
          text: [
            'Mình khai báo schema bằng tay, vì tự động nhận diện từng đoán product_id là số nguyên và làm hỏng phép join.',
            'I declare schemas by hand, because autodetect once read product_id as an integer and broke the join.'
          ]
        },
        dbt: {
          layer: 'gold', icon: 'star', name: 'dbt star schema', sub: ['6 dimension, 2 fact', '6 dimensions, 2 facts'],
          text: [
            'Đi từ staging đến core rồi mart. Toàn bộ lớp core có model contract và kiểm thử dữ liệu, nên không có sản phẩm hay IP nào bị trùng.',
            'Goes from staging to core to mart. The whole core layer has model contracts and data tests, so no product or IP is duplicated.'
          ]
        },
        bi: {
          layer: 'gold', icon: 'chart', name: 'Looker Studio', sub: ['3 góc phân tích', '3 lines of analysis'],
          text: [
            'Dashboard trả lời ba câu hỏi: doanh thu ra sao, sản phẩm nào bán tốt, khách đến từ đâu.',
            'Dashboards answer three questions: how revenue moves, which products sell, and where customers are.'
          ]
        }
      },
      metrics: [
        { value: ['41,4M', '41.4M'], label: ['sự kiện (31 GB) đã vào BigQuery', 'events (31 GB) landed in BigQuery'] },
        { value: ['97,5%', '97.5%'], label: ['danh mục sản phẩm được crawl', 'of the product catalog crawled'] },
        { value: '0', label: ['sản phẩm hay IP bị trùng', 'duplicate products or IPs'] }
      ],
      tags: ['Python', 'MongoDB', 'Playwright', 'GCS', 'Cloud Functions', 'BigQuery', 'dbt', 'Looker Studio'],
      repo: 'E-commerce_Data_Platform'
    },

    {
      id: 'live', category: 'stream', selected: 'dedup',
      title: 'Real-time Clickstream Analytics',
      kind: ['Dự án cá nhân, 2026', 'Personal project, 2026'],
      desc: [
        'Xử lý sự kiện xem sản phẩm theo thời gian thực và cập nhật dashboard liên tục. Mỗi lần chạy đều được đối soát với một kết quả tính độc lập.',
        'Processes product views in real time and keeps a dashboard current. Every run is reconciled against results computed independently.'
      ],
      stages: [['rep'], ['kafka'], ['parse'], ['dedup', 'quar'], ['win'], ['pg'], ['ui', 'rec']],
      links: [['rep', 'kafka'], ['kafka', 'parse'], ['parse', 'dedup'], ['parse', 'quar'], ['dedup', 'win'], ['win', 'pg'], ['pg', 'ui'], ['pg', 'rec']],
      nodes: {
        rep: {
          layer: 'src', icon: 'file', name: ['Sự kiện thật', 'Real events'], sub: ['67.808 sự kiện', '67,808 events'],
          text: [
            'Phát lại sự kiện thật theo đúng thứ tự, đã bỏ email. Khi kiểm thử, mình cố ý chèn thêm bản ghi lỗi, trùng và đến trễ.',
            'Replays real events in their original order with emails removed. In tests I inject invalid, duplicate and late records on purpose.'
          ]
        },
        kafka: {
          layer: 'bronze', icon: 'queue', name: 'Kafka', sub: ['3 broker', '3 brokers'],
          text: [
            'Mỗi sự kiện có 3 bản sao và cần ít nhất 2 bản xác nhận. Producer ghi idempotent nên gửi lại không sinh bản trùng.',
            'Every event has 3 replicas and needs at least 2 acknowledgements. The producer is idempotent, so retries add no duplicates.'
          ]
        },
        parse: {
          layer: 'bronze', icon: 'check', name: ['Kiểm tra schema', 'Schema check'], sub: 'Spark',
          text: [
            'Schema khai báo rõ ràng. Bản ghi hỏng được gắn mã lý do và tách ra, không làm dừng cả luồng.',
            'The schema is explicit. A broken record gets a reason code and is set aside without stopping the stream.'
          ]
        },
        dedup: {
          layer: 'silver', icon: 'filter', name: ['Khử trùng lặp', 'Deduplicate'], sub: ['Watermark 10 phút', '10-minute watermark'],
          text: [
            'Loại sự kiện trùng ID và sự kiện đến quá trễ, tính theo thời điểm xảy ra, trước khi tổng hợp. Nhờ vậy số đếm không bị thổi phồng.',
            'Drops repeated IDs and events that arrive too late, judged by event time, before anything is counted. That keeps the totals honest.'
          ]
        },
        quar: {
          layer: 'src', icon: 'stop', name: ['Cách ly', 'Quarantine'], sub: ['Kèm mã lý do', 'With reason codes'],
          text: [
            'Bản ghi lỗi được lưu vào một bảng riêng cùng lý do, để xem lại được thay vì biến mất trong im lặng.',
            'Bad records go to their own table with the reason, so they can be reviewed and never vanish silently.'
          ]
        },
        win: {
          layer: 'silver', icon: 'time', name: ['Làm giàu, gom theo giờ', 'Enrich, group by hour'], sub: 'Spark on YARN',
          text: [
            'Thêm quốc gia, trình duyệt, hệ điều hành và cờ bot, rồi cộng dồn theo cửa sổ 1 giờ. Checkpoint nằm trên HDFS.',
            'Adds country, browser, OS and a bot flag, then counts in 1-hour windows. Checkpoints live on HDFS.'
          ]
        },
        pg: {
          layer: 'gold', icon: 'db', name: 'PostgreSQL', sub: ['4 bảng tổng hợp', '4 aggregate tables'],
          text: [
            'Mỗi batch ghi đè số đếm hiện tại thay vì cộng thêm. Batch chạy lại vẫn cho đúng một kết quả.',
            'Each batch overwrites the current count and never adds to it, so a re-run batch gives the same result.'
          ]
        },
        ui: {
          layer: 'gold', icon: 'chart', name: 'Streamlit', sub: ['6 báo cáo', '6 reports'],
          text: [
            'Tự làm mới mỗi 10 giây. Mặc định chỉ hiện người thật, vì 40,9% lượt xem đến từ crawler.',
            'Refreshes every 10 seconds. Shows humans only by default, because 40.9% of views come from crawlers.'
          ]
        },
        rec: {
          layer: 'gold', icon: 'check', name: ['Đối soát', 'Reconcile'], sub: ['69/69 khớp', '69/69 match'],
          text: [
            'So từng báo cáo, quốc gia và sản phẩm với kết quả tính riêng từ cùng dữ liệu. Vẫn khớp 69/69 sau khi mình chủ động làm sập driver.',
            'Compares every report, country and product with results computed separately from the same data. Still 69/69 after I killed the driver mid-run.'
          ]
        }
      },
      metrics: [
        { value: '69/69', label: ['phép đối soát khớp', 'reconciliation checks matched'] },
        { value: '93 s', label: ['để phục hồi sau khi driver sập', 'to recover from a driver crash'] },
        { value: ['~800/s', '~800/s'], label: ['sự kiện, chạy ổn định trên một laptop', 'events, sustained on one laptop'] }
      ],
      tags: ['Kafka', 'Spark Structured Streaming', 'YARN', 'HDFS', 'PostgreSQL', 'Streamlit', 'Docker'],
      repo: 'Realtime-Clickstream-Analytics'
    },

    {
      id: 'fda', category: 'ai', selected: 'dd',
      title: ['RAG index cho 142K tài liệu FDA', 'RAG index over 142K FDA documents'],
      kind: ['Freelance Data/AI Engineer, từ 10/2026', 'Freelance Data/AI Engineer, since Oct 2026'],
      desc: [
        'Pipeline medallion trên Azure Databricks biến 90 GB tài liệu thành một RAG index mà mô hình có thể tra cứu, chạy lại bao nhiêu lần cũng an toàn.',
        'A medallion pipeline on Azure Databricks that turns 90 GB of documents into a RAG index a model can search, and that is safe to re-run.'
      ],
      stages: [['docs'], ['ing'], ['dd'], ['emb', 'q'], ['idx', 'guard'], ['ret'], ['llm']],
      links: [['docs', 'ing'], ['ing', 'dd'], ['dd', 'emb'], ['emb', 'idx'], ['q', 'guard'], ['idx', 'ret'], ['guard', 'ret'], ['ret', 'llm']],
      nodes: {
        docs: {
          layer: 'src', icon: 'file', name: ['Tài liệu FDA', 'FDA documents'], sub: ['142K file, 90 GB', '142K files, 90 GB'],
          text: [
            'Nguồn là 142 nghìn tài liệu, tổng cộng 90 GB.',
            'The source: 142 thousand documents, 90 GB in total.'
          ]
        },
        ing: {
          layer: 'bronze', icon: 'check', name: ['Nạp và đối chiếu', 'Ingest and verify'], sub: 'SHA-256',
          text: [
            'Mỗi file được đối chiếu mã SHA-256 sau khi nạp vào Delta Lake. 100% file còn nguyên vẹn.',
            'Each file is verified by SHA-256 after landing in Delta Lake. 100% of files are intact.'
          ]
        },
        dd: {
          layer: 'silver', icon: 'filter', name: ['Lọc file trùng', 'Remove duplicates'], sub: ['Bỏ qua 15%', '15% skipped'],
          text: [
            '15% file là bản trùng và bị loại trước bước embedding, nên không tốn tiền tính lại cùng một nội dung.',
            '15% of files are duplicates and are dropped before embedding, so the same content is never paid for twice.'
          ]
        },
        emb: {
          layer: 'silver', icon: 'vec', name: 'Embedding', sub: ['ID theo hash', 'Hash-based IDs'],
          text: [
            'ID được sinh cố định từ hash. Chạy lại pipeline thì 0 dòng bị thay đổi, và một lần chạy đầy đủ tốn khoảng 2 USD (ước tính).',
            'IDs are deterministic hashes. Re-running changes 0 rows, and a full run costs about $2 (estimated).'
          ]
        },
        q: {
          layer: 'src', icon: 'ask', name: ['Câu hỏi', 'Question'], sub: ['Từ người dùng', 'From a user'],
          text: [
            'Câu hỏi đi vào từ phía người dùng và gặp bộ lọc trước tiên.',
            'Questions come in from users and meet the filter first.'
          ]
        },
        idx: {
          layer: 'gold', icon: 'db', name: 'Lakebase', sub: 'pgvector',
          text: [
            'Nơi lưu vector và nội dung để tra cứu. Đây là lớp Gold của bài toán RAG, giống bảng fact của một warehouse.',
            'Stores the vectors and text for retrieval. This is the Gold layer of a RAG system, much like a fact table in a warehouse.'
          ]
        },
        guard: {
          layer: 'silver', icon: 'stop', name: ['Chặn câu lạc đề', 'Off-topic filter'], sub: ['Chặn 95%', '95% blocked'],
          text: [
            '95% câu hỏi lạc đề bị chặn trước khi gọi LLM, và không câu hợp lệ nào trong 187 câu bị từ chối nhầm.',
            '95% of off-topic questions stop before the LLM, and none of 187 valid questions was refused.'
          ]
        },
        ret: {
          layer: 'gold', icon: 'text', name: ['Truy xuất', 'Retrieval'], sub: ['MRR@10 0,75', 'MRR@10 0.75'],
          text: [
            'Độ chính xác tìm kiếm tăng 25%: MRR@10 từ 0,60 lên 0,75. Tức là tài liệu đúng nằm gần đầu danh sách hơn.',
            'Search accuracy rose 25%: MRR@10 went from 0.60 to 0.75, so the right document sits nearer the top.'
          ]
        },
        llm: {
          layer: 'gold', icon: 'bot', name: ['LLM trả lời', 'LLM answer'], sub: ['3,0 giây', '3.0 seconds'],
          text: [
            'Thời gian phản hồi giảm 60%, từ 7,5 giây xuống 3,0 giây.',
            'Response time fell 60%, from 7.5 to 3.0 seconds.'
          ]
        }
      },
      metrics: [
        { value: ['0,60 → 0,75', '0.60 → 0.75'], label: ['MRR@10, độ chính xác tìm kiếm', 'MRR@10, search accuracy'] },
        { value: ['7,5 → 3,0 s', '7.5 → 3.0 s'], label: ['độ trễ trả lời', 'answer latency'] },
        { value: '600+', label: ['bài kiểm thử tự động', 'automated tests'] }
      ],
      tags: ['Azure Databricks', 'PySpark', 'Delta Lake', 'Unity Catalog', 'Lakebase', 'pgvector']
    },

    {
      id: 'hyb', category: 'ai', selected: 'rrf',
      title: ['Hybrid search cho tài liệu kỹ thuật', 'Hybrid search for engineering documents'],
      kind: ['AI Engineer tại một công ty giải pháp kỹ thuật, từ 8/2026', 'AI Engineer at an engineering solutions company, since Aug 2026'],
      desc: [
        'Kho chunk và dịch vụ tìm kiếm kết hợp hai cách: theo ý nghĩa và theo từ khóa. Câu trả lời luôn kèm nguồn trích dẫn.',
        'A chunk store and a search service that combines meaning and keywords. Answers come with cited sources.'
      ],
      stages: [['chunk'], ['store'], ['vec', 'fts'], ['rrf'], ['api'], ['ans']],
      links: [['chunk', 'store'], ['store', 'vec'], ['store', 'fts'], ['vec', 'rrf'], ['fts', 'rrf'], ['rrf', 'api'], ['api', 'ans']],
      nodes: {
        chunk: {
          layer: 'src', icon: 'file', name: ['Chunk tài liệu', 'Document chunks'], sub: ['Thử tải 120K', 'Tested at 120K'],
          text: [
            'Tài liệu được cắt thành đoạn nhỏ. Kho được thử tải với 120 nghìn chunk tổng hợp.',
            'Documents are cut into small passages. The store was load-tested with 120 thousand synthetic chunks.'
          ]
        },
        store: {
          layer: 'silver', icon: 'db', name: 'PostgreSQL', sub: 'pgvector',
          text: [
            'Vector và văn bản nằm chung một cơ sở dữ liệu, nên không phải vận hành thêm một vector database riêng.',
            'Vectors and text share one database, so there is no separate vector database to run.'
          ]
        },
        vec: {
          layer: 'silver', icon: 'vec', name: 'Vector search', sub: 'BGE',
          text: [
            'Tìm theo ý nghĩa: bắt được câu hỏi diễn đạt khác với cách viết trong tài liệu.',
            'Searches by meaning: catches questions phrased differently from the document.'
          ]
        },
        fts: {
          layer: 'silver', icon: 'text', name: 'Full-text search', sub: 'PostgreSQL',
          text: [
            'Tìm theo từ khóa: bắt đúng mã, ký hiệu và thuật ngữ mà vector hay bỏ sót.',
            'Searches by keyword: catches the codes, symbols and terms that vectors tend to miss.'
          ]
        },
        rrf: {
          layer: 'gold', icon: 'merge', name: ['Gộp hạng RRF', 'RRF fusion'], sub: ['MRR 0,82', 'MRR 0.82'],
          text: [
            'Trộn hai danh sách kết quả theo thứ hạng. MRR tăng từ 0,74 lên 0,82 trên bộ 20 câu hỏi tổng hợp.',
            'Merges the two result lists by rank. MRR rose from 0.74 to 0.82 on a synthetic 20-question set.'
          ]
        },
        api: {
          layer: 'gold', icon: 'api', name: 'FastAPI', sub: 'p95 247 ms',
          text: [
            'Mình sửa một lỗi query plan của PostgreSQL, giảm p95 từ 502 xuống 247 ms trên 120K chunk tổng hợp, dưới ngưỡng cho phép 300 ms.',
            'I fixed a PostgreSQL query-plan issue that took p95 from 502 to 247 ms on 120K synthetic chunks, inside the 300 ms budget.'
          ]
        },
        ans: {
          layer: 'gold', icon: 'bot', name: ['Trả lời kèm nguồn', 'Cited answer'], sub: ['45/55 đúng nguồn', '45/55 right source'],
          text: [
            '45 trên 55 lần, câu trả lời trích đúng nguồn mong đợi, với chi phí khoảng 0,0002 USD mỗi câu hỏi.',
            'In 45 of 55 cases the answer cited the expected source, at about $0.0002 per question.'
          ]
        }
      },
      metrics: [
        { value: ['0,74 → 0,82', '0.74 → 0.82'], label: ['MRR trên 20 câu hỏi tổng hợp', 'MRR on 20 synthetic questions'] },
        { value: '502 → 247 ms', label: ['p95 với 120K chunk tổng hợp', 'p95 on 120K synthetic chunks'] },
        { value: '45/55', label: ['lần trích đúng nguồn', 'answers cited the right source'] }
      ],
      tags: ['FastAPI', 'PostgreSQL', 'pgvector', 'BGE', 'Full-text search', 'RRF']
    }
  ],

  small: [
    {
      title: 'Kafka → Kafka → MongoDB', repo: 'kafka-project-01',
      flow: [{ layer: 'src', name: 'Kafka' }, { layer: 'bronze', name: ['Kafka riêng', 'Own Kafka'] }, { layer: 'silver', name: 'MongoDB' }],
      text: [
        'Chỉ xác nhận offset sau khi đích đã nhận dữ liệu, và ghi upsert theo ID. Đọc lại bao nhiêu lần cũng không mất, không trùng.',
        'Commits an offset only once the target has the data, and upserts by ID. Re-reading loses nothing and duplicates nothing.'
      ]
    },
    {
      title: 'Financial Event Streaming', repo: 'Financial-Event-Streaming-Platform',
      flow: [{ layer: 'src', name: 'Binance' }, { layer: 'bronze', name: 'WebSocket' }, { layer: 'silver', name: 'JSONL' }],
      text: [
        'Thu giá crypto trực tiếp từ API công khai của Binance, tự kết nối lại khi rớt mạng, lưu cả bản gốc lẫn bản đã phân tích. Bước tiếp theo là đưa vào Kafka hoặc Pulsar.',
        'Collects live crypto prices from Binance’s public API, reconnects by itself, and keeps both the original and parsed records. Next step: Kafka or Pulsar.'
      ]
    },
    {
      title: ['Phân tích phim bằng Linux', 'Movie data on the command line'], repo: 'DE_01',
      flow: [{ layer: 'src', name: 'CSV' }, { layer: 'silver', name: 'Shell' }, { layer: 'gold', name: ['Thống kê', 'Stats'] }],
      text: [
        'Sắp xếp, lọc và thống kê bộ dữ liệu phim TMDB (doanh thu, lợi nhuận, thể loại) chỉ bằng lệnh Linux.',
        'Sorts, filters and summarises the TMDB movie dataset (revenue, profit, genre) using only Linux commands.'
      ]
    }
  ],

  compare: {
    layers: ['src', 'bronze', 'silver', 'silver', 'gold'],
    steps: [['Thu thập', 'Collect'], ['Làm sạch', 'Clean'], ['Mô hình hóa', 'Model'], ['Kiểm chứng', 'Verify'], ['Phục vụ', 'Serve']],
    rows: [
      { name: 'Data warehouse', cells: [['Sự kiện, log, API', 'Events, logs, APIs'], ['Khử trùng, kiểm tra schema', 'Deduplicate, check schema'], ['Star schema', 'Star schema'], ['dbt test, đối soát', 'dbt tests, reconciliation'], ['Dashboard', 'Dashboard']] },
      { name: 'RAG index', cells: [['Tài liệu, PDF', 'Documents, PDFs'], ['Lọc file trùng, đối chiếu hash', 'Remove duplicates, verify hashes'], ['Chunk và embedding', 'Chunks and embeddings'], ['MRR, tỉ lệ trích đúng nguồn', 'MRR, citation accuracy'], ['AI Agent', 'AI agent']] }
    ]
  },

  experience: [
    { title: ['Data/AI Engineer, freelance', 'Data/AI Engineer, freelance'],
      time: ['10/2026 đến nay', 'Oct 2026 to present'],
      text: ['RAG index cho 142K tài liệu FDA trên Azure Databricks.', 'RAG index over 142K FDA documents on Azure Databricks.'] },
    { title: ['AI Engineer, công ty giải pháp kỹ thuật', 'AI Engineer, engineering solutions company'],
      time: ['8/2026 đến nay, TP. Hồ Chí Minh', 'Aug 2026 to present, Ho Chi Minh City'],
      text: ['Kho chunk pgvector và hybrid search với FastAPI, PostgreSQL.', 'pgvector chunk store and hybrid search with FastAPI and PostgreSQL.'] },
    { title: ['Cử nhân Khoa học Máy tính, Đại học Bách khoa TP.HCM', 'BSc Computer Science, HCMC University of Technology'],
      time: ['2022 đến 2026, GPA 3,2/4,0', '2022 to 2026, GPA 3.2/4.0'],
      text: ['Tập trung vào Data Engineering, cơ sở dữ liệu và data pipeline.', 'Focused on data engineering, databases and data pipelines.'] },
    { title: ['Tiếng Anh, IELTS Academic 6.0', 'English, IELTS Academic 6.0'] }
  ],

  toolkit: [
    { group: ['Xử lý dữ liệu', 'Data processing'], items: ['Python', 'SQL', 'PySpark', 'Spark Structured Streaming', 'Kafka', 'dbt', 'Playwright'] },
    { group: 'Cloud', items: ['Azure Databricks', 'Unity Catalog', 'Delta Lake', 'Lakebase', 'BigQuery', 'GCS', 'Cloud Functions'] },
    { group: ['Cơ sở dữ liệu', 'Databases'], items: ['PostgreSQL', 'MySQL', 'MongoDB'] },
    { group: ['Dữ liệu cho AI', 'Data for AI'], items: ['pgvector', 'Hybrid search', 'OpenAI API', 'Claude API', ['Đánh giá truy xuất', 'Retrieval evaluation']] },
    { group: ['Vận hành và báo cáo', 'Delivery and reporting'], items: ['FastAPI', 'Docker', 'Git', 'pytest', 'Looker Studio'] }
  ],

  // Chữ trên mô phỏng 3D ở đầu trang
  hero: {
    layers: [
      { name: ['Nguồn thô', 'Raw source'], note: ['lộn xộn, trùng lặp', 'messy, duplicated'] },
      { name: 'Bronze', note: ['giữ nguyên bản gốc', 'kept as received'] },
      { name: 'Silver', note: ['lọc trùng, kiểm tra', 'cleaned, checked'] },
      { name: 'Gold', note: ['mô hình hóa', 'modelled'] }
    ],
    outputs: ['Dashboard', 'AI Agent']
  },

  // Chữ trên nút và thông báo
  ui: {
    pause: ['Tạm dừng', 'Pause'],
    play: ['Chạy tiếp', 'Play'],
    run: ['Chạy thử pipeline', 'Run the pipeline'],
    stop: ['Dừng', 'Stop'],
    step: ['Bước', 'Step'],
    source: ['Mã nguồn trên GitHub', 'Source code on GitHub'],
    noSource: ['Dự án công việc nên mã nguồn không công khai.', 'Client work, so the source code is not public.'],
    copy: ['Sao chép', 'Copy'],
    copied: ['Đã chép', 'Copied'],
    copyFailed: ['Chưa chép được tự động. Nội dung đã được bôi chọn, bạn chép thủ công nhé.', 'Could not copy automatically. The text is selected, so you can copy it yourself.']
  }
};
