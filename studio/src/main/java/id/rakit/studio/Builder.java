package id.rakit.studio;

import com.android.apksig.ApkSigner;
import java.io.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.*;
import java.util.zip.*;

// Both templates are generated from runtime/Main.java and the same Android manifest.
public final class Builder {
    private static final String PACKAGE = "id.rakit.placeholder";
    private static final int VERSION = 123456789;
    private final Map<String,String> names = new HashMap<>();
    private final int version;
    public Builder(String id, String label, String name, int code) {
        if (!id.matches("[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+") || id.length()>120 ||
                label.trim().isEmpty() || label.length()>60 || name.isEmpty() || name.length()>30 ||
                code<1 || code>2100000000) throw new IllegalArgumentException("Periksa ID paket, nama dan versi.");
        names.put(PACKAGE,id);
        names.put("RakitTitle",label);
        names.put("RakitVersion",name);
        version = code;
    }

    static byte[] bytes(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] data = new byte[16384];
        int n;
        while ((n=in.read(data))!=-1) b.write(data,0,n);
        return b.toByteArray();
    }

    private static ByteBuffer le(byte[] data) {
        return ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN);
    }

    private static int locate(byte[] data, byte[] term) {
        outer: for (int i=0; i<=data.length-term.length; i++) {
            for (int j=0; j<term.length; j++) if (data[i+j]!=term[j]) continue outer;
            return i;
        }
        return -1;
    }

    private byte[] manifest(byte[] original) throws IOException {
        ByteBuffer in=le(original);
        int count=in.getInt(16), start=8+in.getInt(28), end=8+in.getInt(12);
        if ((in.getInt(24)&256)!=0 || in.getInt(20)!=0) throw new IOException("Format string pool tidak sesuai");
        ByteArrayOutputStream dst=new ByteArrayOutputStream();
        dst.write(original,0,start);
        int[] offsets=new int[count];
        for(int i=0;i<count;i++){
            int offset=start+in.getInt(36+i*4);
            int length=in.getShort(offset)&65535;
            String s=new String(original,offset+2,length*2,StandardCharsets.UTF_16LE);
            s=names.getOrDefault(s,s);
            offsets[i]=dst.size()-start;
            dst.write(s.length()); dst.write(s.length()>>8);
            dst.write(s.getBytes(StandardCharsets.UTF_16LE)); dst.write(0); dst.write(0);
        }
        while(dst.size()%4!=0) dst.write(0);
        int poolSize=dst.size()-8;
        dst.write(original,end,original.length-end);
        byte[] result=dst.toByteArray();
        ByteBuffer out=le(result);
        out.putInt(4,result.length); out.putInt(12,poolSize);
        for(int i=0;i<count;i++) out.putInt(36+i*4,offsets[i]);
        int v=locate(original,le(new byte[4]).putInt(VERSION).array());
        if(v<end) throw new IOException("versionCode tidak ditemukan");
        out.putInt(v+result.length-original.length,version);
        return result;
    }

    private static int varint(ByteBuffer in) {
        int v=0;
        for(int shift=0;shift<32;shift+=7) {
            int b=in.get()&255;
            v|=(b&127)<<shift;
            if(b<128) return v;
        }
        throw new IllegalArgumentException("Varint");
    }
    private static void varint(OutputStream out,int v) throws IOException {
        while(v>=128){out.write(v|128);v>>>=7;}
        out.write(v);
    }

    // Walk only protobuf messages that contain a known template field.
    private byte[] proto(byte[] data) throws IOException {
        boolean message=locate(data,new byte[]{(byte)149,(byte)154,(byte)239,58})>=0;
        for(Map.Entry<String,String> item:names.entrySet()){
            byte[] key=item.getKey().getBytes(StandardCharsets.UTF_8);
            if(Arrays.equals(data,key)) return item.getValue().getBytes(StandardCharsets.UTF_8);
            if(locate(data,key)>=0) message=true;
        }
        if(!message) return data;
        ByteBuffer in=ByteBuffer.wrap(data);
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        while(in.hasRemaining()){
            int tag=varint(in);
            varint(out,tag);
            switch(tag&7){
                case 0: int n=varint(in); varint(out,n==VERSION?version:n); break;
                case 2:
                    byte[] field=new byte[varint(in)];in.get(field);
                    field=proto(field);varint(out,field.length);out.write(field);break;
                case 1: case 5:
                    int len=(tag&7)==1?8:4;
                    out.write(data,in.position(),len);in.position(in.position()+len);break;
                default: throw new IOException("Format protobuf tidak sesuai.");
            }
        }
        return out.toByteArray();
    }

    static void add(ZipOutputStream out,String name,byte[] data) throws IOException {
        ZipEntry item=new ZipEntry(name);
        if(name.equals("resources.arsc")){
            CRC32 crc=new CRC32();crc.update(data);
            item.setMethod(ZipEntry.STORED);item.setSize(data.length);item.setCrc(crc.getValue());
        }
        out.putNextEntry(item);out.write(data);out.closeEntry();
    }

    public void build(InputStream shell, File dest, boolean bundle, byte[] html, byte[] icon,
                      PrivateKey privateKey, X509Certificate certificate) throws Exception {
        File raw=File.createTempFile("unsigned",".zip",dest.getParentFile());
        try {
            try(ZipInputStream input=new ZipInputStream(shell);ZipOutputStream zip=new ZipOutputStream(new FileOutputStream(raw))){
                ZipEntry entry;
                while((entry=input.getNextEntry())!=null){
                    String path=entry.getName();
                    byte[] content=bytes(input);
                    if(path.endsWith("drawable/icon.png")) content=icon;
                    else if(path.equals("AndroidManifest.xml")) content=manifest(content);
                    else if(path.equals("resources.arsc")){
                        int offset=locate(content,PACKAGE.getBytes(StandardCharsets.UTF_16LE));
                        if(offset<0) throw new IOException("Resource tidak valid");
                        Arrays.fill(content,offset,offset+256,(byte)0);
                        byte[] id=names.get(PACKAGE).getBytes(StandardCharsets.UTF_16LE);
                        System.arraycopy(id,0,content,offset,id.length);
                    } else if(path.endsWith("/AndroidManifest.xml") || path.endsWith("resources.pb")) content=proto(content);
                    add(zip,path,content);
                }
                add(zip,(bundle?"base/":"")+"assets/index.html",html);
            }
            ApkSigner.SignerConfig signer=new ApkSigner.SignerConfig.Builder("RAKIT",privateKey,
                    Collections.singletonList(certificate)).build();
            new ApkSigner.Builder(Collections.singletonList(signer)).setInputApk(raw).setOutputApk(dest)
                .setMinSdkVersion(30).setV1SigningEnabled(bundle).setV2SigningEnabled(!bundle)
                .setV3SigningEnabled(false).setV4SigningEnabled(false).setAlignmentPreserved(false).build().sign();
        } finally { raw.delete(); }
    }
}
